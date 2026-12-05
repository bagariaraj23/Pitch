import assert from "node:assert/strict";
import { sniffImage, stripImageMetadata } from "./avatar";
import { birthdayFields, birthdayLabel } from "./profile";

const jpeg = Uint8Array.from([
  0xff, 0xd8,
  0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
  0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46,
  0xff, 0xda, 0x00, 0x02, 0x01, 0x02,
  0xff, 0xd9,
]);

assert.equal(sniffImage(jpeg), "image/jpeg");
const stripped = stripImageMetadata(jpeg);
assert.ok(stripped);
assert.equal(stripped.includes(0xe1), false);
assert.equal(stripped[0], 0xff);
assert.equal(stripped[1], 0xd8);
assert.equal(stripped.at(-2), 0xff);
assert.equal(stripped.at(-1), 0xd9);

assert.equal(sniffImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])), "image/png");
assert.equal(stripImageMetadata(Uint8Array.from([1, 2, 3])), null);

assert.deepEqual(birthdayFields(null, null), { birthdayDay: null, birthdayMonth: null });
assert.deepEqual(birthdayFields(6, 12), { birthdayDay: 6, birthdayMonth: 12 });
assert.equal(birthdayLabel(6, 12), "6 December");
assert.throws(() => birthdayFields(31, 2));
assert.throws(() => birthdayFields(6, null));

console.log("avatar checks passed");
