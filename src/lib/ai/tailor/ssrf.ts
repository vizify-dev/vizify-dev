import { lookup } from "node:dns/promises";
import net from "node:net";

export class UnsafeUrlError extends Error {}
export type Resolver = (host: string) => Promise<string[]>;

const defaultResolver: Resolver = async (host) =>
  (await lookup(host, { all: true })).map((r) => r.address);

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const l = ip.toLowerCase();
  if (l === "::" || l === "::1") return true;
  if (l.startsWith("::ffff:")) {
    const tail = l.slice(7);
    return net.isIPv4(tail) ? isPrivateIp(tail) : true; // hex-mapped form: block
  }
  return /^(fc|fd|fe[89ab])/.test(l);
}

/** Parses a user-supplied job URL and rejects anything that isn't a public http(s) host. */
export async function assertPublicUrl(
  raw: string,
  resolve: Resolver = defaultResolver,
): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("Invalid URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new UnsafeUrlError("Only http(s) URLs are allowed");
  if (url.username || url.password)
    throw new UnsafeUrlError("URLs with credentials are not allowed");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal"))
    throw new UnsafeUrlError("Host not allowed");
  const addrs = net.isIP(host)
    ? [host]
    : await resolve(host).catch(() => {
        throw new UnsafeUrlError("Host could not be resolved");
      });
  if (addrs.length === 0 || addrs.some(isPrivateIp)) throw new UnsafeUrlError("Host not allowed");
  return url;
}
