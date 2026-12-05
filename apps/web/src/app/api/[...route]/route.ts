import { handle } from "hono/vercel";
import app from "@clippay/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const honoHandler = handle(app);

async function safeHandle(req: Request): Promise<Response> {
  try {
    return await honoHandler(req);
  } catch (err) {
    console.error("ClipPay API route error:", err);
    return Response.json(
      {
        error: err instanceof Error ? err.message : String(err),
        code: "CLIPPAY_API_INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

export const GET = safeHandle;
export const POST = safeHandle;
export const PUT = safeHandle;
export const PATCH = safeHandle;
export const DELETE = safeHandle;
export const OPTIONS = safeHandle;
