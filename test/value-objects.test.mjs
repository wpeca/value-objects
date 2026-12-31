import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CountryCode,
  CreatedAt,
  Currency,
  DateOfBirth,
  DisplayName,
  FirstName,
  Identifier,
  InvalidCountryCodeError,
  InvalidCreatedAtError,
  InvalidCurrencyError,
  InvalidDateOfBirthError,
  InvalidDisplayNameError,
  InvalidFirstNameError,
  InvalidIdentifierError,
  InvalidLastNameError,
  InvalidLocaleError,
  InvalidModifiedAtError,
  InvalidMoneyAmountError,
  InvalidPasswordError,
  InvalidPasswordHashError,
  InvalidPhoneNumberError,
  InvalidSlugError,
  InvalidUsernameError,
  InvalidWebsiteUrlError,
  LastName,
  Locale,
  ModifiedAt,
  MoneyAmount,
  Password,
  PhoneNumber,
  Slug,
  Username,
  WebsiteUrl,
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
    assert.throws(
      () => CreatedAt.create(new Date(Number.NaN)),
      InvalidCreatedAtError,
    );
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
    assert.throws(
      () => PhoneNumber.create("4155552671"),
      InvalidPhoneNumberError,
    );
    assert.throws(
      () => PhoneNumber.create("+0123456789"),
      InvalidPhoneNumberError,
    );
    assert.throws(() => PhoneNumber.create("+123456"), InvalidPhoneNumberError);
    assert.throws(
      () => PhoneNumber.create("+1234567890123456"),
      InvalidPhoneNumberError,
    );
    assert.throws(
      () => PhoneNumber.create("+1 415 CALL NOW"),
      InvalidPhoneNumberError,
    );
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
    assert.throws(
      () => Identifier.create(Number.POSITIVE_INFINITY),
      InvalidIdentifierError,
    );
    assert.throws(
      () => Identifier.create(Number.MAX_SAFE_INTEGER + 1),
      InvalidIdentifierError,
    );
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
    assert.throws(
      () => DisplayName.create("a".repeat(51)),
      InvalidDisplayNameError,
    );
    assert.throws(
      () => DisplayName.create("Ada\nLovelace"),
      InvalidDisplayNameError,
    );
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
    assert.throws(() => Username.create("a".repeat(31)), InvalidUsernameError);
    assert.throws(() => Username.create("ada lovelace"), InvalidUsernameError);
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

describe("MoneyAmount", () => {
  it("stores exact amounts in minor units with a currency", () => {
    const price = MoneyAmount.create(" 19.99 ", "usd");

    assert.equal(price.amount, 19.99);
    assert.equal(price.minorUnits, 1999);
    assert.equal(price.currency.reveal(), "USD");
    assert.equal(price.reveal(), 19.99);
    assert.equal(price.toString(), "19.99 USD");
    assert.equal(JSON.stringify(price), '{"amount":19.99,"currency":"USD"}');
    assert.equal(
      price.equals(MoneyAmount.create(19.99, Currency.create("USD"))),
      true,
    );
    assert.equal(price.equals(MoneyAmount.create("19.99", "EUR")), false);
    assert.equal(price.equals(MoneyAmount.create("19.98", "USD")), false);

    assert.equal(MoneyAmount.create("0.05", "USD").toString(), "0.05 USD");
    assert.equal(MoneyAmount.create("-0", "USD").toString(), "0.00 USD");
    assert.equal(MoneyAmount.create("-5.5", "USD").minorUnits, -550);
    assert.equal(MoneyAmount.create("-5.5", "USD").toString(), "-5.50 USD");
    assert.equal(
      JSON.stringify(MoneyAmount.create("-5.5", "USD")),
      '{"amount":-5.5,"currency":"USD"}',
    );
  });

  it("supports currencies with 0, 3, and 4 decimal places", () => {
    const yen = MoneyAmount.create("100", "JPY");
    const dinar = MoneyAmount.create("1.234", "KWD");
    const unidad = MoneyAmount.create("1.2345", "CLF");

    assert.equal(yen.minorUnits, 100);
    assert.equal(yen.amount, 100);
    assert.equal(yen.toString(), "100 JPY");
    assert.equal(dinar.minorUnits, 1234);
    assert.equal(dinar.amount, 1.234);
    assert.equal(dinar.toString(), "1.234 KWD");
    assert.equal(unidad.minorUnits, 12345);
    assert.equal(unidad.toString(), "1.2345 CLF");
  });

  it("accepts numbers, strings, signs, exponents, and trailing zeros", () => {
    assert.equal(MoneyAmount.create(12, "USD").toString(), "12.00 USD");
    assert.equal(MoneyAmount.create(".5", "USD").toString(), "0.50 USD");
    assert.equal(MoneyAmount.create("12.3400", "USD").minorUnits, 1234);
    assert.equal(MoneyAmount.create("+1.5", "USD").minorUnits, 150);
    assert.equal(MoneyAmount.create("1e2", "USD").minorUnits, 10000);
    assert.equal(
      MoneyAmount.create("90071992547409.91", "USD").minorUnits,
      Number.MAX_SAFE_INTEGER,
    );
  });

  it("rejects invalid amounts and unsupported currencies", () => {
    assert.throws(() => MoneyAmount.create("", "USD"), InvalidMoneyAmountError);
    assert.throws(
      () => MoneyAmount.create("   ", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create(Number.NaN, "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create(Number.POSITIVE_INFINITY, "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("abc", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1,000.00", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("$10", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1.234", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("0.001", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1.5", "JPY"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1.2345", "KWD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("90071992547409.92", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1e100", "USD"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1", "XAU"),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => MoneyAmount.create("1", "XXX"),
      InvalidMoneyAmountError,
    );
    assert.throws(() => MoneyAmount.create("1", "ZZZ"), InvalidCurrencyError);
  });

  it("adds, subtracts, and multiplies amounts in the same currency", () => {
    const ten = MoneyAmount.create("10.25", "USD");
    const twoFifty = MoneyAmount.create("2.50", "USD");

    assert.equal(ten.add(twoFifty).toString(), "12.75 USD");
    assert.equal(ten.subtract(twoFifty).toString(), "7.75 USD");
    assert.equal(ten.multiply(3).toString(), "30.75 USD");
    assert.equal(
      MoneyAmount.create("0.05", "USD").multiply(0.5).toString(),
      "0.03 USD",
    );
    assert.equal(
      MoneyAmount.create("-0.05", "USD").multiply(0.5).toString(),
      "-0.03 USD",
    );
    assert.throws(
      () => ten.add(MoneyAmount.create("1.00", "EUR")),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => ten.subtract(MoneyAmount.create("1.00", "EUR")),
      InvalidMoneyAmountError,
    );
    assert.throws(
      () => ten.add(MoneyAmount.create("90071992547409.91", "USD")),
      InvalidMoneyAmountError,
    );
    assert.throws(() => ten.multiply(Number.NaN), InvalidMoneyAmountError);
    assert.throws(
      () => ten.multiply(Number.POSITIVE_INFINITY),
      InvalidMoneyAmountError,
    );
  });
});

describe("CountryCode", () => {
  it("normalizes ISO 3166-1 alpha-2 codes to uppercase", () => {
    const country = CountryCode.create("  us  ");

    assert.equal(country.reveal(), "US");
    assert.equal(country.toString(), "US");
    assert.equal(JSON.stringify(country), '"US"');
    assert.equal(country.length, 2);
    assert.equal(country.equals(CountryCode.create("US")), true);
    assert.equal(country.equals(CountryCode.create("GB")), false);
  });

  it("accepts officially assigned codes", () => {
    for (const code of ["AD", "AX", "BQ", "BR", "GB", "JP", "US", "ZA", "ZW"]) {
      assert.equal(CountryCode.create(code).reveal(), code);
    }
  });

  it("rejects malformed and unassigned codes", () => {
    assert.throws(() => CountryCode.create(""), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("   "), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("U"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("USA"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("U1"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("U$"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("U S"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("ABC"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("UK"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("XX"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("XK"), InvalidCountryCodeError);
    assert.throws(() => CountryCode.create("ＵＳ"), InvalidCountryCodeError);
  });
});

describe("WebsiteUrl", () => {
  it("normalizes valid http and https URLs", () => {
    const website = WebsiteUrl.create("  HTTPS://Example.COM:443  ");

    assert.equal(website.reveal(), "https://example.com/");
    assert.equal(website.toString(), "https://example.com/");
    assert.equal(JSON.stringify(website), '"https://example.com/"');
    assert.equal(website.length, 20);
    assert.equal(
      website.equals(WebsiteUrl.create("https://example.com")),
      true,
    );
    assert.equal(
      website.equals(WebsiteUrl.create("http://example.com/")),
      false,
    );

    const docs = WebsiteUrl.create(
      "https://Example.COM/docs?q=hello world#top",
    );

    assert.equal(docs.reveal(), "https://example.com/docs?q=hello%20world#top");
    assert.equal(
      WebsiteUrl.create("http://example.com/path").reveal(),
      "http://example.com/path",
    );
  });

  it("rejects invalid website URLs", () => {
    assert.throws(() => WebsiteUrl.create(""), InvalidWebsiteUrlError);
    assert.throws(() => WebsiteUrl.create("   "), InvalidWebsiteUrlError);
    assert.throws(
      () => WebsiteUrl.create("example.com"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create("ftp://example.com"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create("mailto:user@example.com"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create("javascript:alert(1)"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create("https://user:pass@example.com"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create("https://user@example.com"),
      InvalidWebsiteUrlError,
    );
    assert.throws(() => WebsiteUrl.create("https://"), InvalidWebsiteUrlError);
    assert.throws(() => WebsiteUrl.create("not a url"), InvalidWebsiteUrlError);
    assert.throws(
      () => WebsiteUrl.create("https://example.com/\npath"),
      InvalidWebsiteUrlError,
    );
    assert.throws(
      () => WebsiteUrl.create(`https://example.com/${"a".repeat(2048)}`),
      InvalidWebsiteUrlError,
    );
  });
});

describe("DateOfBirth", () => {
  it("accepts YYYY-MM-DD strings and Date objects as date-only values", () => {
    const dateOfBirth = DateOfBirth.create(" 1990-01-31 ");

    assert.equal(dateOfBirth.toString(), "1990-01-31");
    assert.equal(dateOfBirth.toJSON(), "1990-01-31");
    assert.equal(
      JSON.stringify({ dateOfBirth }),
      '{"dateOfBirth":"1990-01-31"}',
    );
    assert.equal(
      dateOfBirth.equals(
        DateOfBirth.create(new Date("1990-01-31T15:45:00.000Z")),
      ),
      true,
    );
    assert.equal(dateOfBirth.equals(DateOfBirth.create("1990-02-01")), false);
    assert.equal(
      dateOfBirth.reveal().toISOString(),
      "1990-01-31T00:00:00.000Z",
    );
  });

  it("returns a defensive copy from reveal", () => {
    const dateOfBirth = DateOfBirth.create("1990-01-31");
    const date = dateOfBirth.reveal();
    date.setUTCFullYear(1999);

    assert.equal(dateOfBirth.toString(), "1990-01-31");
  });

  it("accepts today's UTC date", () => {
    const today = new Date().toISOString().slice(0, 10);

    assert.equal(DateOfBirth.create(today).toString(), today);
  });

  it("rejects invalid formats, calendar dates, and future dates", () => {
    assert.throws(() => DateOfBirth.create(""), InvalidDateOfBirthError);
    assert.throws(() => DateOfBirth.create("   "), InvalidDateOfBirthError);
    assert.throws(
      () => DateOfBirth.create("1990-1-31"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("31-01-1990"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("1990/01/31"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("1990-02-30"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("1990-13-01"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("1990-00-10"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("1990-01-01T00:00:00.000Z"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("not-a-date"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create(new Date(Number.NaN)),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create("2999-01-01"),
      InvalidDateOfBirthError,
    );
    assert.throws(
      () => DateOfBirth.create(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)),
      InvalidDateOfBirthError,
    );
  });
});

describe("Locale", () => {
  it("normalizes BCP 47 tags to canonical form", () => {
    const locale = Locale.create("  pt-br  ");

    assert.equal(locale.reveal(), "pt-BR");
    assert.equal(locale.toString(), "pt-BR");
    assert.equal(JSON.stringify(locale), '"pt-BR"');
    assert.equal(locale.length, 5);
    assert.equal(locale.equals(Locale.create("PT-BR")), true);
    assert.equal(locale.equals(Locale.create("en-US")), false);
    assert.equal(Locale.create("ZH-hant-tw").reveal(), "zh-Hant-TW");
  });

  it("accepts language, script, region, and extension subtags", () => {
    for (const tag of [
      "en",
      "en-US",
      "es-419",
      "zh-Hant-TW",
      "en-US-u-ca-gregory",
    ]) {
      assert.equal(Locale.create(tag).reveal(), tag);
    }
  });

  it("rejects invalid locales", () => {
    assert.throws(() => Locale.create(""), InvalidLocaleError);
    assert.throws(() => Locale.create("   "), InvalidLocaleError);
    assert.throws(() => Locale.create("en_US"), InvalidLocaleError);
    assert.throws(() => Locale.create("not a locale"), InvalidLocaleError);
    assert.throws(() => Locale.create("123"), InvalidLocaleError);
    assert.throws(() => Locale.create("en,fr"), InvalidLocaleError);
    assert.throws(() => Locale.create("en-US, fr"), InvalidLocaleError);
    assert.throws(() => Locale.create("en--US"), InvalidLocaleError);
    assert.throws(() => Locale.create("en\u0000US"), InvalidLocaleError);
  });
});

describe("Slug", () => {
  it("trims, lowercases, and exposes the slug", () => {
    const slug = Slug.create("  Hello-World  ");

    assert.equal(slug.reveal(), "hello-world");
    assert.equal(slug.toString(), "hello-world");
    assert.equal(JSON.stringify(slug), '"hello-world"');
    assert.equal(slug.length, 11);
    assert.equal(slug.equals(Slug.create("HELLO-WORLD")), true);
    assert.equal(slug.equals(Slug.create("hello-world-2")), false);
  });

  it("accepts valid slugs at the length boundaries", () => {
    for (const value of [
      "a",
      "hello",
      "hello-world",
      "post-123",
      "a1-b2-c3",
      "a".repeat(100),
    ]) {
      assert.equal(Slug.create(value).reveal(), value);
    }
  });

  it("rejects invalid slugs", () => {
    assert.throws(() => Slug.create(""), InvalidSlugError);
    assert.throws(() => Slug.create("   "), InvalidSlugError);
    assert.throws(() => Slug.create("hello world"), InvalidSlugError);
    assert.throws(() => Slug.create("hello_world"), InvalidSlugError);
    assert.throws(() => Slug.create("hello.world"), InvalidSlugError);
    assert.throws(() => Slug.create("hello--world"), InvalidSlugError);
    assert.throws(() => Slug.create("-hello"), InvalidSlugError);
    assert.throws(() => Slug.create("hello-"), InvalidSlugError);
    assert.throws(() => Slug.create("hello!"), InvalidSlugError);
    assert.throws(() => Slug.create("café"), InvalidSlugError);
    assert.throws(() => Slug.create("a".repeat(101)), InvalidSlugError);
    assert.throws(() => Slug.create("hello\nworld"), InvalidSlugError);
  });
});
