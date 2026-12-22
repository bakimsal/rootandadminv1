// Beklenen hatalar fırlatılmaz, bu tiple döner (docs/conventions.md, Error handling).
export type ErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "RATE_LIMITED";

export type Result<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      error: {
        code: ErrorCode;
        message: string;
        fields?: Record<string, string>;
      };
    };
