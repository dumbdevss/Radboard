import { getAuth } from "@/lib/auth/server";

/** Proxies the auth API (sign-in, session refresh, …) to Neon Auth. */
type Ctx = { params: Promise<{ path: string[] }> };
const forward = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE") => (request: Request, ctx: Ctx) =>
  getAuth().handler()[method](request, ctx);

export const GET = forward("GET");
export const POST = forward("POST");
export const PUT = forward("PUT");
export const PATCH = forward("PATCH");
export const DELETE = forward("DELETE");
