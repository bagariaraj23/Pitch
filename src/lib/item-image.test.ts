import assert from "node:assert/strict";
import { itemPhotoAccess, publicImageUrl } from "./item-image";

const base = {
  status: "OPEN",
  hasImage: true,
  personal: true,
  ownerListed: false,
  profileVisible: false,
  onOccasion: false,
  codeMatches: false,
};

assert.equal(itemPhotoAccess({ ...base, ownerListed: true, profileVisible: true }), "public");
assert.equal(itemPhotoAccess({ ...base, profileVisible: true }), "private");
assert.equal(itemPhotoAccess(base), "hidden");
assert.equal(itemPhotoAccess({ ...base, status: "REMOVED", ownerListed: true, profileVisible: true }), "hidden");
assert.equal(itemPhotoAccess({ ...base, hasImage: false, ownerListed: true, profileVisible: true }), "hidden");
assert.equal(
  itemPhotoAccess({ ...base, personal: false, onOccasion: true }),
  "private",
);
assert.equal(
  itemPhotoAccess({ ...base, personal: false, codeMatches: true }),
  "private",
);
assert.equal(itemPhotoAccess({ ...base, personal: false }), "hidden");
assert.equal(publicImageUrl({ id: "item-1", imageType: "image/jpeg", imageUrl: "" }, "diwali-secret"), "/api/items/item-1/image?code=diwali-secret");
assert.equal(publicImageUrl({ id: "item-1", imageType: "", imageUrl: "https://cdn.example/shirt.jpg" }), "https://cdn.example/shirt.jpg");

console.log("item image checks passed");
