import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CreatedAt,
  Currency,
  DisplayName,
  FirstName,
  Identifier,
  InvalidCreatedAtError,
  InvalidCurrencyError,
  InvalidDisplayNameError,
  InvalidFirstNameError,
  InvalidIdentifierError,
  InvalidLastNameError,
  InvalidModifiedAtError,
  InvalidPasswordError,
  InvalidPasswordHashError,
  InvalidPhoneNumberError,
  InvalidUsernameError,
  LastName,
  ModifiedAt,
  Password,
  PhoneNumber,
  Username,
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

describe("CreatedAt", () => {
  it("accepts Date, ISO string, and epoch milliseconds", () => {
    const iso = "2020-01-01T00:00:00.000Z";
    const fromDate = CreatedAt.create(new Date(iso));
    const fromString = CreatedAt.create(iso);
    const fromEpoch = CreatedAt.create(Date.parse(iso));

    assert.equal(fromDate.toString(), iso);
    assert.equal(fromDate.equals(fromString), true);
    assert.equal(fromDate.equals(fromEpoch), true);
    assert.equal(JSON.stringify({ fromDate }), `{"fromDate":"${iso}"}`);
  });

  it("returns a defensive copy from reveal", () => {
    const createdAt = CreatedAt.create("2020-01-01T00:00:00.000Z");
    const date = createdAt.reveal();
    date.setFullYear(1999);

    assert.equal(createdAt.toString(), "2020-01-01T00:00:00.000Z");
  });

  it("creates the current time with now", () => {
    const before = Date.now();
    const createdAt = CreatedAt.now();

    assert.ok(createdAt.reveal().getTime() >= before);
    assert.ok(createdAt.reveal().getTime() <= Date.now());
  });

  it("rejects invalid and future timestamps", () => {
    assert.throws(() => CreatedAt.create("not-a-date"), InvalidCreatedAtError);
    assert.throws(() => CreatedAt.create(new Date(Number.NaN)), InvalidCreatedAtError);
    assert.throws(
      () => CreatedAt.create(Date.now() + 10 * 60 * 1000),
      InvalidCreatedAtError,
    );
  });
});

describe("ModifiedAt", () => {
  it("accepts valid timestamps and exposes them as ISO-8601", () => {
    const iso = "2020-01-02T00:00:00.000Z";
    const modifiedAt = ModifiedAt.create(iso);

    assert.equal(modifiedAt.toString(), iso);
    assert.equal(JSON.stringify({ modifiedAt }), `{"modifiedAt":"${iso}"}`);
    assert.equal(modifiedAt.equals(ModifiedAt.create(new Date(iso))), true);
  });

  it("rejects timestamps before the creation time", () => {
    const createdAt = CreatedAt.create("2020-01-02T00:00:00.000Z");

    assert.throws(
      () => ModifiedAt.create("2020-01-01T00:00:00.000Z", createdAt),
      InvalidModifiedAtError,
    );
  });

  it("accepts timestamps equal to or after the creation time", () => {
    const createdAt = CreatedAt.create("2020-01-02T00:00:00.000Z");

    assert.equal(
      ModifiedAt.create("2020-01-02T00:00:00.000Z", createdAt).equals(
        ModifiedAt.create(createdAt.reveal()),
      ),
      true,
    );
    assert.equal(
      ModifiedAt.create("2020-01-03T00:00:00.000Z", createdAt).toString(),
      "2020-01-03T00:00:00.000Z",
    );
  });

  it("creates the current time with now", () => {
    const createdAt = CreatedAt.create("2020-01-01T00:00:00.000Z");
    const before = Date.now();
    const modifiedAt = ModifiedAt.now(createdAt);

    assert.ok(modifiedAt.reveal().getTime() >= before);
  });

  it("rejects invalid and future timestamps", () => {
    assert.throws(() => ModifiedAt.create("nope"), InvalidModifiedAtError);
    assert.throws(
      () => ModifiedAt.create(Date.now() + 10 * 60 * 1000),
      InvalidModifiedAtError,
    );
  });
});

describe("PhoneNumber", () => {
  it("normalizes formatted input to E.164", () => {
    const phone = PhoneNumber.create("  +1 (415) 555-2671  ");

    assert.equal(phone.reveal(), "+14155552671");
    assert.equal(phone.toString(), "+14155552671");
    assert.equal(JSON.stringify(phone), '"+14155552671"');
    assert.equal(phone.length, 12);
    assert.equal(phone.equals(PhoneNumber.create("+14155552671")), true);
    assert.equal(phone.equals(PhoneNumber.create("+14155552672")), false);
  });

  it("rejects invalid phone numbers", () => {
    assert.throws(() => PhoneNumber.create("   "), InvalidPhoneNumberError);
    assert.throws(() => PhoneNumber.create("4155552671"), InvalidPhoneNumberError);
    assert.throws(() => PhoneNumber.create("+0123456789"), InvalidPhoneNumberError);
    assert.throws(() => PhoneNumber.create("+123456"), InvalidPhoneNumberError);
    assert.throws(() => PhoneNumber.create("+1234567890123456"), InvalidPhoneNumberError);
    assert.throws(() => PhoneNumber.create("+1 415 CALL NOW"), InvalidPhoneNumberError);
  });
});

describe("Identifier", () => {
  it("accepts non-negative integers and numeric strings", () => {
    const fromNumber = Identifier.create(42);
    const fromString = Identifier.create(" 42 ");
    const zero = Identifier.create(0);

    assert.equal(fromNumber.reveal(), 42);
    assert.equal(fromNumber.toString(), "42");
    assert.equal(JSON.stringify({ fromNumber }), '{"fromNumber":42}');
    assert.equal(fromNumber.equals(fromString), true);
    assert.equal(fromNumber.equals(Identifier.create(43)), false);
    assert.equal(zero.reveal(), 0);
  });

  it("rejects negative, non-integer, and non-numeric values", () => {
    assert.throws(() => Identifier.create(-1), InvalidIdentifierError);
    assert.throws(() => Identifier.create("-1"), InvalidIdentifierError);
    assert.throws(() => Identifier.create(1.5), InvalidIdentifierError);
    assert.throws(() => Identifier.create("1.5"), InvalidIdentifierError);
    assert.throws(() => Identifier.create("abc"), InvalidIdentifierError);
    assert.throws(() => Identifier.create(""), InvalidIdentifierError);
    assert.throws(() => Identifier.create(Number.NaN), InvalidIdentifierError);
    assert.throws(() => Identifier.create(Number.POSITIVE_INFINITY), InvalidIdentifierError);
    assert.throws(() => Identifier.create(Number.MAX_SAFE_INTEGER + 1), InvalidIdentifierError);
  });
});

describe("Currency", () => {
  it("normalizes ISO 4217 codes to uppercase", () => {
    const currency = Currency.create("  usd  ");

    assert.equal(currency.reveal(), "USD");
    assert.equal(currency.toString(), "USD");
    assert.equal(JSON.stringify(currency), '"USD"');
    assert.equal(JSON.stringify({ currency }), '{"currency":"USD"}');
    assert.equal(currency.length, 3);
    assert.equal(currency.equals(Currency.create("USD")), true);
    assert.equal(currency.equals(Currency.create("eur")), false);
  });

  it("accepts ISO 4217 fund, metal, and special codes", () => {
    for (const code of [
      "EUR",
      "JPY",
      "XAD",
      "XAU",
      "XDR",
      "XTS",
      "XXX",
      "ZWG",
    ]) {
      assert.equal(Currency.create(code).reveal(), code);
    }
  });

  it("rejects malformed and unsupported currency codes", () => {
    assert.throws(() => Currency.create(""), InvalidCurrencyError);
    assert.throws(() => Currency.create("   "), InvalidCurrencyError);
    assert.throws(() => Currency.create("US"), InvalidCurrencyError);
    assert.throws(() => Currency.create("USDT"), InvalidCurrencyError);
    assert.throws(() => Currency.create("US1"), InvalidCurrencyError);
    assert.throws(() => Currency.create("US$"), InvalidCurrencyError);
    assert.throws(() => Currency.create("U S D"), InvalidCurrencyError);
    assert.throws(() => Currency.create("U\nSD"), InvalidCurrencyError);
    assert.throws(() => Currency.create("ABC"), InvalidCurrencyError);
    assert.throws(() => Currency.create("BTC"), InvalidCurrencyError);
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

describe("Username", () => {
  it("trims, lowercases, and exposes the username", () => {
    const username = Username.create("  Ada.Lovelace_1  ");

    assert.equal(username.reveal(), "ada.lovelace_1");
    assert.equal(username.toString(), "ada.lovelace_1");
    assert.equal(JSON.stringify(username), '"ada.lovelace_1"');
    assert.equal(username.length, 14);
    assert.equal(username.equals(Username.create("ADA.LOVELACE_1")), true);
    assert.equal(username.equals(Username.create("grace.hopper")), false);
  });

  it("accepts letters, numbers, dots, hyphens, and underscores", () => {
    for (const value of [
      "ada",
      "user123",
      "ada_lovelace",
      "ada-lovelace",
      "ada.lovelace",
      "123user",
      "a".repeat(30),
    ]) {
      assert.equal(Username.create(value).reveal(), value);
    }
  });

  it("rejects invalid usernames", () => {
    assert.throws(() => Username.create(""), InvalidUsernameError);
    assert.throws(() => Username.create("   "), InvalidUsernameError);
    assert.throws(() => Username.create("ab"), InvalidUsernameError);
    assert.throws(() => Username.create(" a "), InvalidUsernameError);
    assert.throws(
      () => Username.create("a".repeat(31)),
      InvalidUsernameError,
    );
    assert.throws(
      () => Username.create("ada lovelace"),
      InvalidUsernameError,
    );
    assert.throws(() => Username.create("ada!"), InvalidUsernameError);
    assert.throws(
      () => Username.create("ada@example.com"),
      InvalidUsernameError,
    );
    assert.throws(() => Username.create("josé"), InvalidUsernameError);
    assert.throws(() => Username.create("_ada"), InvalidUsernameError);
    assert.throws(() => Username.create("ada_"), InvalidUsernameError);
    assert.throws(() => Username.create("-ada"), InvalidUsernameError);
    assert.throws(() => Username.create("ada."), InvalidUsernameError);
    assert.throws(() => Username.create("___"), InvalidUsernameError);
    assert.throws(() => Username.create("ada\nlovelace"), InvalidUsernameError);
  });
});
