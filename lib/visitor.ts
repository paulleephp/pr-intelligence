import { isIP } from "node:net";

const IPV6_GROUPS = 8;
const IPV6_NETWORK_GROUPS = 4; // 64 bits
const IPV4_IN_IPV6 = "::ffff:";

const ipv6Network = (address: string): string => {
  // URL writes every spelling of an address the same way: lower case, no leading zeros, zeros as `::`.
  const normalized = new URL(`http://[${address}]`).hostname.slice(1, -1);
  // Those addresses share their first 64 bits, so each one counts on its own.
  if (normalized.startsWith(IPV4_IN_IPV6)) {
    return normalized;
  }

  const [start, end = ""] = normalized.split("::");
  const startGroups = start.split(":").filter(Boolean);
  const endGroups = end.split(":").filter(Boolean);
  const zeros = Array(IPV6_GROUPS - startGroups.length - endGroups.length).fill("0");
  return [...startGroups, ...zeros, ...endGroups].slice(0, IPV6_NETWORK_GROUPS).join(":");
};

/**
 * What a visitor is counted by: the IPv4 address, or the first 64 bits of the IPv6 address, because
 * one connection usually has that whole range. Null if the header has no valid address.
 */
export const getVisitorKey = (forwardedFor: string | null): string | null => {
  // Caddy sends one address. If there are ever more, only the last was added by our own proxy.
  const address = forwardedFor?.split(",").at(-1)?.trim() ?? "";
  const version = isIP(address);
  if (version === 0 || address.includes("%")) {
    return null;
  }
  return version === 6 ? ipv6Network(address) : address;
};
