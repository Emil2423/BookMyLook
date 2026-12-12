import { AxiosError, AxiosHeaders } from "axios";
import { normalizeApiError } from "@/api/errors";
import { unwrapList } from "@/api/unwrap";

describe("unwrapList", () => {
  it("extracts items from both DRF paginated payloads and plain arrays", () => {
    expect(unwrapList([{ id: 1 }, { id: 2 }])).toEqual([{ id: 1 }, { id: 2 }]);
    expect(
      unwrapList({
        count: 2,
        next: null,
        previous: null,
        results: [{ id: 10 }, { id: 20 }],
      }),
    ).toEqual([{ id: 10 }, { id: 20 }]);
  });
});

describe("normalizeApiError", () => {
  it("normalizes DRF detail messages, field errors, and HTTP status codes", () => {
    const conflictErr = new AxiosError(
      "Conflict",
      "409",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { detail: "Slot already booked" },
      },
    );
    expect(normalizeApiError(conflictErr)).toEqual({
      status: 409,
      message: "Slot already booked",
      fieldErrors: {},
    });

    const validationErr = new AxiosError(
      "Bad Request",
      "400",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { price: ["Must be positive"] },
      },
    );
    const parsed = normalizeApiError(validationErr);
    expect(parsed.status).toBe(400);
    expect(parsed.message).toContain("Must be positive");
    expect(parsed.fieldErrors.price).toEqual(["Must be positive"]);
  });
});
