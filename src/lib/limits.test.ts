import assert from "node:assert/strict";
import { clientAddress } from "./rate-limit";
import { publicCode } from "./occasions";
import { accessTokenStale } from "./session-time";

const spoofed = new Request("https://uphaar.test/api/auth/login", {
  headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
});
assert.equal(clientAddress(spoofed), "5.6.7.8");

const unnamed = new Request("https://uphaar.test/api/auth/login");
assert.equal(clientAddress(unnamed), null);

const supplied = new Request("https://uphaar.test/api/auth/login", {
  headers: {
    "x-forwarded-for": "203.0.113.9",
    "x-vercel-forwarded-for": "198.51.100.4",
    "cf-connecting-ip": "198.51.100.8",
    "x-real-ip": "198.51.100.14",
  },
});
assert.equal(clientAddress(supplied), "203.0.113.9");

const onlySupplied = new Request("https://uphaar.test/api/auth/login", {
  headers: { "x-real-ip": "198.51.100.14", "cf-connecting-ip": "198.51.100.8" },
});
assert.equal(clientAddress(onlySupplied), null);

const code = publicCode("Priya farewell");
assert.match(code, /^priya-farewell-[A-Za-z0-9_-]{12}$/);
assert.notEqual(publicCode("birthday"), publicCode("birthday"));

function token(exp: number) {
  const body = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `aaa.${body}.ccc`;
}
assert.equal(accessTokenStale(undefined), true);
assert.equal(accessTokenStale(token(Math.floor(Date.now() / 1000) + 60)), false);
assert.equal(accessTokenStale(token(Math.floor(Date.now() / 1000) - 5)), true);

console.log("limit checks passed");
