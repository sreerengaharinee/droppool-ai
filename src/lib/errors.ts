export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorResponse(e: unknown): Response {
  if (e instanceof ApiError) {
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
  console.error("[droppool] unexpected error", e);
  return Response.json({ error: "Something went wrong on our side.", code: "INTERNAL" }, { status: 500 });
}
