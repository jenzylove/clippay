import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import type { ClipPayDatabase, LedgerState } from "./db.js";

/**
 * Durable ledger for serverless deployments.
 *
 * Campaign spend, paid views and the video to wallet lock must survive cold starts,
 * or the same Short could be paid twice. The whole ledger lives in one private Vercel
 * Blob, and every write request runs under a store wide lock so two payouts can never
 * read the same balance at the same time.
 */

const STATE_PATH = "ledger/state.json";
const LOCK_PATH = "ledger/lock.json";
// Longer than the longest function run (maxDuration 300 s), so a live payout never loses its lock.
const LOCK_TTL_MS = 320_000;
const LOCK_WAIT_MS = 15_000;

const insideWrite = new AsyncLocalStorage<boolean>();
let writesInFlight = 0;

export function durableLedgerEnabled(): boolean {
  if (process.env.VITEST === "true") return false;
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) return false;
  return process.env.VERCEL === "1" || process.env.CLIPPAY_LEDGER === "blob";
}

async function readJson<T>(pathname: string): Promise<T | null> {
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res || !res.stream) return null;
  const text = await new Response(res.stream).text();
  return JSON.parse(text) as T;
}

export async function pullLedger(db: ClipPayDatabase): Promise<void> {
  db.importState(await readJson<LedgerState>(STATE_PATH));
}

export async function pushLedger(db: ClipPayDatabase): Promise<void> {
  await put(STATE_PATH, JSON.stringify(db.exportState()), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquireLock(owner: string): Promise<void> {
  const deadline = Date.now() + LOCK_WAIT_MS;
  while (Date.now() < deadline) {
    try {
      await put(LOCK_PATH, JSON.stringify({ owner, expiresAt: Date.now() + LOCK_TTL_MS }), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "application/json",
      });
      return;
    } catch {
      const held = await readJson<{ owner?: string; expiresAt?: number }>(LOCK_PATH).catch(() => null);
      if (held && typeof held.expiresAt === "number" && held.expiresAt < Date.now()) {
        const again = await readJson<{ owner?: string }>(LOCK_PATH).catch(() => null);
        if (again?.owner === held.owner) await del(LOCK_PATH).catch(() => undefined);
        continue;
      }
      await sleep(400);
    }
  }
  throw new LedgerBusyError();
}

export class LedgerBusyError extends Error {
  constructor() {
    super("ClipPay is finishing another payout. Please try again in a minute.");
  }
}

/**
 * Runs a write under the store wide lock: load the latest ledger, run, save, unlock.
 * Nested calls (an internal request made inside a write) reuse the outer lock.
 */
/** Save the ledger now, inside a write: used to store a pending receipt before money moves. */
export async function checkpointLedger(db: ClipPayDatabase): Promise<void> {
  if (durableLedgerEnabled() && insideWrite.getStore()) await pushLedger(db);
}

async function releaseLock(owner: string): Promise<void> {
  // Only remove the lock if it is still ours
  const held = await readJson<{ owner?: string }>(LOCK_PATH).catch(() => null);
  if (held?.owner === owner) await del(LOCK_PATH).catch(() => undefined);
}

export async function withLedgerWrite<T>(db: ClipPayDatabase, fn: () => Promise<T>): Promise<T> {
  if (!durableLedgerEnabled() || insideWrite.getStore()) return fn();
  const owner = randomUUID();
  await acquireLock(owner);
  writesInFlight++;
  try {
    await pullLedger(db);
    try {
      return await insideWrite.run(true, fn);
    } finally {
      // Save even when the handler fails part way, so a payout that already settled is never forgotten.
      await pushLedger(db);
    }
  } finally {
    writesInFlight--;
    await releaseLock(owner);
  }
}

export async function withLedgerRead<T>(db: ClipPayDatabase, fn: () => Promise<T>): Promise<T> {
  if (!durableLedgerEnabled() || insideWrite.getStore()) return fn();
  // Never reload the shared ledger under a payout that is still running in this instance,
  // including one that started while this read was in flight
  if (writesInFlight === 0) {
    const state = await readJson<LedgerState>(STATE_PATH);
    if (writesInFlight === 0) db.importState(state);
  }
  return fn();
}
