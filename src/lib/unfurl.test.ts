import assert from "node:assert/strict";
import { isPrivateAddress, parseProductHtml, rupeesFromPrice } from "./unfurl";

assert.equal(isPrivateAddress("127.0.0.1"), true);
assert.equal(isPrivateAddress("10.1.2.3"), true);
assert.equal(isPrivateAddress("192.168.1.9"), true);
assert.equal(isPrivateAddress("169.254.169.254"), true);
assert.equal(isPrivateAddress("8.8.8.8"), false);
assert.equal(isPrivateAddress("::1"), true);

assert.equal(rupeesFromPrice("1,299", null), 1299);
assert.equal(rupeesFromPrice("19.99", "USD"), null);
assert.equal(rupeesFromPrice("850.40", "INR"), 850);

const product = parseProductHtml(
  `<html><head>
    <meta property="og:title" content="Linen shirt | Example Shop">
    <meta property="og:image" content="https://cdn.example/shirt.jpg">
    <meta property="product:price:amount" content="1850">
    <meta property="product:price:currency" content="INR">
  </head></html>`,
  "https://shop.example/shirt",
);
assert.equal(product.title, "Linen shirt");
assert.equal(product.imageUrl, "https://cdn.example/shirt.jpg");
assert.equal(product.amountRupees, 1850);
assert.equal(product.merchant, "shop.example");

console.log("unfurl checks passed");
