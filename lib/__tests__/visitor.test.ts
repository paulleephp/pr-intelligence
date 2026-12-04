/**
 * getVisitorKey (S6-T12, #91): what a visitor is counted by, from the X-Forwarded-For header that
 * Caddy sets. Two requests with the same key share one limit.
 */
import { describe, expect, it } from "vitest";
import { getVisitorKey } from "@/lib/visitor";

describe("getVisitorKey", () => {
  it("uses the whole IPv4 address", () => {
    expect(getVisitorKey("203.0.113.7")).toBe("203.0.113.7");
  });

  // Only our own proxy adds the last address; a visitor can send the ones before it.
  it("uses the last address when there are several", () => {
    expect(getVisitorKey("198.51.100.1, 203.0.113.7")).toBe("203.0.113.7");
  });

  it.each([
    ["no header", null],
    ["an empty header", ""],
    ["text that isn't an address", "unknown"],
    ["an IPv6 address with a zone", "fe80::1%eth0"],
  ])("gives null for %s", (_, header) => {
    expect(getVisitorKey(header)).toBeNull();
  });

  it.each([
    ["another address in the /64", "2001:db8:1:2::1", "2001:db8:1:2:ffff:ffff:ffff:ffff"],
    ["another spelling", "2001:db8:1:2::1", "2001:0DB8:0001:0002:0000:0000:0000:0001"],
    ["zeros shortened inside the first 64 bits", "2001:db8::1", "2001:db8:0:0:5:6:7:8"],
    ["zeros shortened at the start", "::1", "0:0:0:0:5:6:7:8"],
  ])("gives one key for an IPv6 address and %s", (_, a, b) => {
    expect(getVisitorKey(a)).not.toBeNull();
    expect(getVisitorKey(a)).toBe(getVisitorKey(b));
  });

  it.each([
    ["IPv6 addresses in two /64s", "2001:db8:1:2::1", "2001:db8:1:3::1"],
    ["a /64 of zeros and the next one", "2001:db8::1", "2001:db8:0:1::1"],
    // They share their first 64 bits, so they would all be one visitor.
    ["IPv4 addresses written as IPv6", "::ffff:203.0.113.7", "::ffff:203.0.113.8"],
  ])("gives different keys for %s", (_, a, b) => {
    expect(getVisitorKey(a)).not.toBeNull();
    expect(getVisitorKey(b)).not.toBeNull();
    expect(getVisitorKey(a)).not.toBe(getVisitorKey(b));
  });
});
