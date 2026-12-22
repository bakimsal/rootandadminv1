// İsteği yapanın IP adresi (spec 0102, D-9).
import { isIPv4, isIPv6 } from "node:net";

const UNKNOWN_IP = "bilinmiyor";

// Vercel `x-vercel-forwarded-for`'a ziyaretçinin adresini yazar; yerelde `next start` `x-forwarded-for`'u doldurur.
export function clientIp(headers: Pick<Headers, "get">): string {
  const value =
    headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for");
  const ip = value?.split(",")[0].trim() ?? "";
  if (isIPv4(ip)) return ip;
  if (!isIPv6(ip)) return UNKNOWN_IP;
  const groups = ipv6Groups(ip);
  // IPv6 yazımıyla gelen IPv4 (`::ffff:1.2.3.4`).
  if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff) {
    return [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255]
      .map(String)
      .join(".");
  }
  return ip.toLowerCase();
}

// Kilidin saydığı adres: IPv6'da bir kişi `/64` ağındaki bütün adresleri kullanabilir.
export function lockoutAddress(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const network = ipv6Groups(ip).slice(0, 4);
  return `${network.map((g) => g.toString(16)).join(":")}::/64`;
}

function ipv6Groups(ip: string): number[] {
  // URL ayrıştırıcısı bütün yazımları tek biçime indirir; bölge eki (`%eth0`) adresin parçası değildir.
  const { hostname } = new URL(`http://[${ip.split("%")[0]}]`);
  const [head, tail] = hostname.slice(1, -1).split("::");
  const parse = (part: string | undefined) =>
    part ? part.split(":").map((g) => parseInt(g, 16)) : [];
  const start = parse(head);
  const end = parse(tail);
  return [...start, ...Array(8 - start.length - end.length).fill(0), ...end];
}
