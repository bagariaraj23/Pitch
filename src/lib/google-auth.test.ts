import assert from "node:assert/strict";
import { clientErrorText } from "./client-error";
import { acceptedGoogleClaims } from "./google-auth";

const hidden = new Error(
  "Invalid `prisma.user.findUnique()` invocation:\n\n\nAuthentication failed against database server at `localhost`, the provided database credentials for `pitch` are not valid.\n\nPlease make sure to provide valid database credentials.\npostgresql://pitch:secret@localhost:5432/pitch",
);
assert.equal(
  clientErrorText(hidden),
  "Authentication failed against database server at `localhost`, the provided database credentials for `pitch` are not valid.",
);
assert.equal(clientErrorText(new Error("postgresql://user:secret@localhost/db")), "postgresql://…");

const audience = "1234567890-app.apps.googleusercontent.com";
const valid = {
  iss: "https://accounts.google.com",
  aud: audience,
  email: "Asha@Example.com",
  email_verified: true,
  sub: "109876543210987654321",
  name: "Asha Rao",
};

assert.deepEqual(acceptedGoogleClaims(valid, [audience]), {
  email: "asha@example.com",
  sub: "109876543210987654321",
  name: "Asha Rao",
});
assert.equal(acceptedGoogleClaims({ ...valid, email_verified: false }, [audience]), null);
assert.equal(acceptedGoogleClaims({ ...valid, email_verified: "true" }, [audience]), null);
assert.equal(acceptedGoogleClaims({ ...valid, iss: "https://evil.example" }, [audience]), null);
assert.equal(acceptedGoogleClaims({ ...valid, aud: "other-client.apps.googleusercontent.com" }, [audience]), null);
assert.equal(acceptedGoogleClaims({ ...valid, sub: "bad sub" }, [audience]), null);
assert.equal(acceptedGoogleClaims({ ...valid, email: "not-an-email" }, [audience]), null);
assert.equal(acceptedGoogleClaims(valid, []), null);

console.log("google claim checks passed");
