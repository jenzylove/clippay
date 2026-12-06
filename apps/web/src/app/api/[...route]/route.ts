import { handle } from "hono/vercel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

let cachedHandler: ((req: Request) => Response | Promise<Response>) | null = null;

async function getHandler(): Promise<(req: Request) => Response | Promise<Response>> {
  if (cachedHandler) return cachedHandler;
  const mod = await import("@clippay/api");
  const app = mod.default;
  cachedHandler = handle(app);
  return cachedHandler;
}

async function safeHandle(req: Request): Promise<Response> {
  try {
    const handler = await getHandler();
    return await handler(req);
  } catch (err) {
    console.error("ClipPay API route error:", err);
    return Response.json(
      {
        error: "Something went wrong on our side. Please try again in a minute.",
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
