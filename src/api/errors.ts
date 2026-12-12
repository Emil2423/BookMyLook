import { isAxiosError } from "axios";

export interface ApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string[]>;
}

/** Normalizes Axios / DRF responses into a predictable ApiError shape. */
export function normalizeApiError(error: unknown): ApiError {
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    "message" in error &&
    "fieldErrors" in error
  ) {
    return error as ApiError;
  }

  if (isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as unknown;
    const fieldErrors: Record<string, string[]> = {};
    let message = error.message || "Request failed";

    const collectRecord = (record: Record<string, unknown>, collected: string[]) => {
      for (const [key, val] of Object.entries(record)) {
        if (Array.isArray(val)) {
          const list = val.map((item) => String(item));
          fieldErrors[key] = list;
          collected.push(...list);
        } else if (typeof val === "string") {
          fieldErrors[key] = [val];
          collected.push(val);
        } else if (val && typeof val === "object") {
          const nested = Object.values(val as Record<string, unknown>).flatMap((v) =>
            Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : [],
          );
          if (nested.length > 0) {
            fieldErrors[key] = nested;
            collected.push(...nested);
          }
        }
      }
    };

    if (Array.isArray(data)) {
      const list = data.map((item) => String(item)).filter((s) => s.trim().length > 0);
      if (list.length > 0) {
        fieldErrors.non_field_errors = list;
        message = list[0];
      }
    } else if (data && typeof data === "object") {
      const record = data as Record<string, unknown>;
      if (typeof record.detail === "string" && record.detail.trim()) {
        message = record.detail;
      } else if (Array.isArray(record.detail) && record.detail.length > 0) {
        const list = record.detail.map((item) => String(item));
        fieldErrors.detail = list;
        message = list[0];
      } else if (record.detail && typeof record.detail === "object") {
        const collected: string[] = [];
        collectRecord(record.detail as Record<string, unknown>, collected);
        if (collected.length > 0) {
          message = collected[0];
        }
      } else if (typeof record.message === "string" && record.message.trim()) {
        message = record.message;
      } else {
        const collected: string[] = [];
        collectRecord(record, collected);
        if (collected.length > 0) {
          message = collected[0];
        }
      }
    }

    return { status, message, fieldErrors };
  }

  if (error instanceof Error) {
    return { status: 0, message: error.message, fieldErrors: {} };
  }

  return { status: 0, message: "Unexpected error", fieldErrors: {} };
}
