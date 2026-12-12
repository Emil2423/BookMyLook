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
    const data = error.response?.data as Record<string, unknown> | undefined;
    const fieldErrors: Record<string, string[]> = {};
    let message = error.message || "Request failed";

    if (data && typeof data === "object") {
      if (typeof data.detail === "string" && data.detail.trim()) {
        message = data.detail;
      } else if (typeof data.message === "string" && data.message.trim()) {
        message = data.message;
      } else {
        const collected: string[] = [];
        for (const [key, val] of Object.entries(data)) {
          if (Array.isArray(val)) {
            const list = val.map((item) => String(item));
            fieldErrors[key] = list;
            collected.push(...list);
          } else if (typeof val === "string") {
            fieldErrors[key] = [val];
            collected.push(val);
          }
        }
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
