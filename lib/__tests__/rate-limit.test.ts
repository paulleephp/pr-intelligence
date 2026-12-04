/**
 * lib/rate-limit.ts (S6-T12, #91): the limit's value, how many visitors are counted, and which clock
 * is used. How the limit works is tested through the routes: app/__tests__/api-rate-limit.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMIT } from "@/lib/constants";

const MAX_VISITORS = 10_000;

// A fresh module per test: it keeps the counts.
let countRequest: typeof import("@/lib/rate-limit").countRequest;

const useUp = (visitor: string) => {
  for (let i = 0; i < RATE_LIMIT.MAX_REQUESTS; i++) {
    expect(countRequest(visitor)).toBe(0);
  }
  expect(countRequest(visitor)).toBeGreaterThan(0);
};

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  ({ countRequest } = await import("@/lib/rate-limit"));
});

afterEach(() => {
  vi.useRealTimers();
});

// The only test with the number in it: the others read the constant.
it("allows 40 requests a minute, which is 20 analyses", () => {
  expect(RATE_LIMIT.MAX_REQUESTS).toBe(40);
});

describe("countRequest", () => {
  // Many different addresses must not fill the server's memory, or block a new visitor.
  it("keeps 10,000 visitors, then drops the oldest count to let a new visitor in", () => {
    useUp("oldest");
    useUp("second");
    for (let i = 2; i < MAX_VISITORS; i++) {
      expect(countRequest(`visitor-${i}`)).toBe(0);
    }
    expect(countRequest("oldest")).toBeGreaterThan(0); // the list is full, and nobody is dropped yet

    useUp("new"); // let in, and counted like anyone else

    expect(countRequest("second")).toBeGreaterThan(0);
    expect(countRequest("oldest")).toBe(0); // dropped, so it starts again at zero
  });

  it("isn't affected by a change to the server's clock", () => {
    useUp("visitor");

    vi.setSystemTime(Date.now() + 3_600_000);

    expect(countRequest("visitor")).toBe(60);
  });
});
