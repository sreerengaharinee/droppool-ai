import { ApiError } from "./errors";

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const text = await req.text();
    return (text ? JSON.parse(text) : {}) as T;
  } catch {
    throw new ApiError(400, "BAD_JSON", "Request body must be valid JSON.");
  }
}

export const origin = (req: Request): string => {
  const u = new URL(req.url);
  return `${u.protocol}//${u.host}`;
};

export const noStore = { "Cache-Control": "no-store" };
