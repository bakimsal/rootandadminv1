import { describe, expect, it } from "vitest";
import { clientIp, lockoutAddress } from "./client-ip";
import { attemptKey } from "./lockout";

describe("istek yapanın adresi (spec 0102, D-9)", () => {
  it.each([
    [{ "x-vercel-forwarded-for": "203.0.113.7" }, "203.0.113.7"],
    [
      {
        "x-vercel-forwarded-for": "203.0.113.7",
        "x-forwarded-for": "198.51.100.1",
      },
      "203.0.113.7",
    ],
    [{ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }, "198.51.100.1"],
    [{ "x-forwarded-for": "::ffff:198.51.100.1" }, "198.51.100.1"],
    [{ "x-forwarded-for": "2001:DB8::1" }, "2001:db8::1"],
    [{ "x-forwarded-for": "uydurma" }, "bilinmiyor"],
    [{}, "bilinmiyor"],
  ])("%j → %s", (headers, ip) => {
    expect(clientIp(new Headers(headers as Record<string, string>))).toBe(ip);
  });

  it("IPv6'da aynı /64 ağı tek adrestir, komşu ağ değildir (AC-3)", () => {
    const network = "2001:db8:1:2::/64";
    expect(lockoutAddress("2001:db8:1:2::1")).toBe(network);
    expect(lockoutAddress("2001:0db8:0001:0002:ffff:1:2:3")).toBe(network);
    expect(lockoutAddress("2001:db8:1:3::1")).not.toBe(network);
    expect(lockoutAddress("::1")).toBe("0:0:0:0::/64");
    expect(lockoutAddress("203.0.113.7")).toBe("203.0.113.7");
  });

  it("deneme anahtarı e-postanın yazımından etkilenmez ve onu göstermez", () => {
    const key = attemptKey("yazar@example.com", "203.0.113.7");
    expect(attemptKey(" YAZAR@example.com ", "203.0.113.7")).toBe(key);
    expect(attemptKey("yazar@example.com", "203.0.113.8")).not.toBe(key);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });
});
