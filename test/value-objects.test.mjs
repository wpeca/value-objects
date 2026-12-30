import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DisplayName,
  FirstName,
  InvalidDisplayNameError,
  InvalidFirstNameError,
  InvalidLastNameError,
  InvalidPasswordError,
  InvalidPasswordHashError,
  LastName,
  Password,
} from "../dist/index.js";

describe("Password", () => {
  it("hashes a valid plaintext and validates it", async () => {
    const password = await Password.create("s3cret-pass");
    const hash = password.toHash();

    assert.match(hash, /^scrypt\$16384\$8\$1\$[^$]+\$[^$]+$/);
    assert.equal(await password.validate("s3cret-pass"), true);
    assert.equal(await password.validate("wrong-pass"), false);
  });

  it("uses a fresh salt on every create", async () => {
    const a = await Password.create("s3cret-pass");
    const b = await Password.create("s3cret-pass");

    assert.notEqual(a.toHash(), b.toHash());
    assert.equal(a.equals(b), false);
  });

  it("rehydrates from a stored hash", async () => {
    const original = await Password.create("s3cret-pass");
    const restored = Password.fromHash(original.toHash());

    assert.equal(restored.equals(original), true);
    assert.equal(await restored.validate("s3cret-pass"), true);
    assert.equal(await restored.validate("wrong-pass"), false);
  });

  it("rejects plaintexts that violate the policy", async () => {
    await assert.rejects(Password.create("short"), InvalidPasswordError);
    await assert.rejects(
      Password.create("a".repeat(129)),
      InvalidPasswordError,
    );
    await assert.rejects(Password.create(" ".repeat(12)), InvalidPasswordError);
  });

  it("returns false for empty or over-long plaintext in validate", async () => {
    const password = await Password.create("s3cret-pass");

    assert.equal(await password.validate(""), false);
    assert.equal(await password.validate("a".repeat(129)), false);
  });

  it("rejects malformed hashes", () => {
    assert.throws(
      () => Password.fromHash("not-a-hash"),
      InvalidPasswordHashError,
    );
    assert.throws(
      () =>
        Password.fromHash(
          "bcrypt$16384$8$1$c2FsdHNhbHRzYWx0c2FsdA==$a2V5a2V5a2V5a2V5a2V5a2V5",
        ),
      InvalidPasswordHashError,
    );
    assert.throws(
      () =>
        Password.fromHash(
          "scrypt$12345$8$1$c2FsdHNhbHRzYWx0c2FsdA==$a2V5a2V5a2V5a2V5a2V5a2V5",
        ),
      InvalidPasswordHashError,
    );
    assert.throws(
      () =>
        Password.fromHash("scrypt$16384$8$1$c2FsdA==$a2V5a2V5a2V5a2V5a2V5a2V5"),
      InvalidPasswordHashError,
    );
  });

  it("redacts the hash in toString and toJSON", async () => {
    const password = await Password.create("s3cret-pass");

    assert.equal(String(password), "Password(********)");
    assert.equal(JSON.stringify({ password }), '{"password":"[REDACTED]"}');
  });
});

describe("DisplayName", () => {
  it("trims and exposes the name", () => {
    const name = DisplayName.create("  Ada Lovelace  ");

    assert.equal(name.reveal(), "Ada Lovelace");
    assert.equal(name.toString(), "Ada Lovelace");
    assert.equal(JSON.stringify(name), '"Ada Lovelace"');
    assert.equal(name.length, 12);
    assert.equal(name.equals(DisplayName.create("Ada Lovelace")), true);
    assert.equal(name.equals(DisplayName.create("Grace Hopper")), false);
  });

  it("rejects invalid names", () => {
    assert.throws(() => DisplayName.create("   "), InvalidDisplayNameError);
    assert.throws(() => DisplayName.create("a".repeat(51)), InvalidDisplayNameError);
    assert.throws(() => DisplayName.create("Ada\nLovelace"), InvalidDisplayNameError);
  });
});

describe("FirstName", () => {
  it("trims and exposes the name", () => {
    const name = FirstName.create("  Ada  ");

    assert.equal(name.reveal(), "Ada");
    assert.equal(name.toString(), "Ada");
    assert.equal(JSON.stringify(name), '"Ada"');
    assert.equal(name.length, 3);
    assert.equal(name.equals(FirstName.create("Ada")), true);
    assert.equal(name.equals(FirstName.create("Grace")), false);
  });

  it("rejects invalid names", () => {
    assert.throws(() => FirstName.create("   "), InvalidFirstNameError);
    assert.throws(
      () => FirstName.create("a".repeat(101)),
      InvalidFirstNameError,
    );
    assert.throws(
      () => FirstName.create("Ada\nLovelace"),
      InvalidFirstNameError,
    );
  });
});

describe("LastName", () => {
  it("trims and exposes the name", () => {
    const name = LastName.create("  Lovelace  ");

    assert.equal(name.reveal(), "Lovelace");
    assert.equal(name.toString(), "Lovelace");
    assert.equal(JSON.stringify(name), '"Lovelace"');
    assert.equal(name.length, 8);
    assert.equal(name.equals(LastName.create("Lovelace")), true);
    assert.equal(name.equals(LastName.create("Byron")), false);
  });

  it("rejects invalid names", () => {
    assert.throws(() => LastName.create("   "), InvalidLastNameError);
    assert.throws(() => LastName.create("a".repeat(101)), InvalidLastNameError);
    assert.throws(
      () => LastName.create("Love\u0000lace"),
      InvalidLastNameError,
    );
  });
});
