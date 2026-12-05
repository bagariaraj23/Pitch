import assert from "node:assert/strict";
import { fetchPublicImage } from "./remote-image";

async function main() {
  assert.equal(await fetchPublicImage("http://127.0.0.1/secret.jpg"), null);
  assert.equal(await fetchPublicImage(""), null);
  console.log("remote image checks passed");
}

void main();
