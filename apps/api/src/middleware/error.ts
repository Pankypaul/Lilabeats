import type { NextFunction, Request, RequestHandler, Response } from 'express';

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void | Response>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, 'Not found'));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? ((err as { status: number }).status)
      : 500;

  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Internal server error';

  const details =
    typeof err === 'object' && err !== null && 'details' in err ? (err as { details?: unknown }).details : undefined;

  // Never leak secrets/stack traces to clients. Log a minimal server-side message.
  if (status >= 500) {
    console.error('[api] error:', message);
  }

  const body: { error: string; details?: unknown } = { error: message };
  if (details !== undefined && status < 500) {
    body.details = details;
  }

  res.status(status).json(body);
}
