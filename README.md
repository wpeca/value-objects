# value-objects

Small TypeScript package of domain value objects: `Password`, `FirstName`,
`LastName`, `DisplayName`, `Username`, `Slug`, `PhoneNumber`, `Identifier`,
`Currency`, `MoneyAmount`, `CountryCode`, `WebsiteUrl`, `Locale`,
`DateOfBirth`, `CreatedAt`, and `ModifiedAt`. Zero runtime dependencies —
password hashing uses Node's built-in `node:crypto` (scrypt).

Each value object guarantees it is valid: constructors are private, and
instances can only be created through validated static factories.

## Requirements

- Node.js 20+
- pnpm 10+

## Development

```sh
pnpm install
pnpm build       # compile src/ to dist/
pnpm typecheck   # type-check without emitting
pnpm test        # build, then run the node:test suite
```

## Usage

### Password

`Password` holds a self-describing scrypt hash (`scrypt$N$r$p$salt$key`), never
the plaintext. Hashing is async, and every call uses a fresh random salt.

```ts
import {
  Password,
  InvalidPasswordError,
  InvalidPasswordHashError,
} from "value-objects";

// Sign-up: validate policy and hash
const password = await Password.create("s3cret-pass"); // 8–128 chars, non-blank
const hash = password.toHash(); // persist this

// Login: rehydrate from the stored hash and validate
const stored = Password.fromHash(hash); // throws InvalidPasswordHashError if malformed
const isValid = await stored.validate("s3cret-pass"); // true
const isWrong = await stored.validate("wrong-pass"); // false
```

Error handling:

```ts
try {
  await Password.create(input.password);
} catch (error) {
  if (error instanceof InvalidPasswordError) {
    // policy violation, e.g. "Password must be at least 8 characters long"
  } else {
    throw error;
  }
}
```

`toString()` and `toJSON()` redact the hash (`"Password(********)"` /
`"[REDACTED]"`), so logging a `Password` never leaks it. Use `toHash()` when
you need the hash for persistence.

### FirstName / LastName / DisplayName

Names are trimmed, must be non-blank, and contain no control or format
characters. `FirstName` and `LastName` are limited to 100 characters;
`DisplayName` is limited to 50.

```ts
import {
  FirstName,
  LastName,
  InvalidFirstNameError,
  InvalidLastNameError,
} from "value-objects";

const firstName = FirstName.create("  Ada  "); // "Ada"
const lastName = LastName.create("Lovelace");

firstName.reveal(); // "Ada"
firstName.toString(); // "Ada"
firstName.length; // 3
firstName.equals(FirstName.create("Ada")); // true

const displayName = DisplayName.create("  Ada Lovelace  "); // "Ada Lovelace"
```

Invalid input throws `InvalidFirstNameError`, `InvalidLastNameError`, or
`InvalidDisplayNameError`.

### Username

Usernames are trimmed and normalized to lowercase, so they compare
case-insensitively. They must be 3–30 characters long, contain only ASCII
letters, digits, dots, hyphens, and underscores, and start and end with a
letter or digit.

```ts
import { Username, InvalidUsernameError } from "value-objects";

const username = Username.create("  Ada_Lovelace  ");

username.reveal(); // "ada_lovelace"
username.toString(); // "ada_lovelace"
username.length; // 12
username.equals(Username.create("ADA_LOVELACE")); // true
```

Invalid input throws `InvalidUsernameError`.

### Slug

Slugs are trimmed and normalized to lowercase. They must be non-blank, at most
100 characters long, and contain only ASCII letters and digits separated by
single hyphens; leading, trailing, and consecutive hyphens are rejected.

```ts
import { Slug, InvalidSlugError } from "value-objects";

const slug = Slug.create("  Hello-World  ");

slug.reveal(); // "hello-world"
slug.toString(); // "hello-world"
slug.length; // 11
slug.equals(Slug.create("HELLO-WORLD")); // true
```

Invalid input throws `InvalidSlugError`.

### PhoneNumber

Phone numbers are normalized to E.164 format. Spaces, hyphens, parentheses,
and dots are stripped; the number must start with `+`, a non-zero country
code, and contain 7 to 15 digits in total.

```ts
import { PhoneNumber, InvalidPhoneNumberError } from "value-objects";

const phone = PhoneNumber.create("  +1 (415) 555-2671  ");

phone.reveal(); // "+14155552671"
phone.toString(); // "+14155552671"
phone.length; // 12
phone.equals(PhoneNumber.create("+14155552671")); // true
```

Invalid input throws `InvalidPhoneNumberError`.

### Identifier

`Identifier` holds a non-negative safe integer. It accepts a number or a
decimal-digit string (useful for database rows) and normalizes it to a number.
Zero is allowed; negatives, fractions, unsafe integers, and non-numeric values
are rejected.

```ts
import { Identifier, InvalidIdentifierError } from "value-objects";

const id = Identifier.create("42");

id.reveal(); // 42
id.toString(); // "42"
id.equals(Identifier.create(42)); // true
```

Invalid input throws `InvalidIdentifierError`.

### Currency

`Currency` holds an active ISO 4217 currency code. Input is trimmed and
normalized to uppercase; blank, malformed, and unsupported codes are rejected.
The full ISO 4217 list is supported, including fund, precious-metal, testing
(`XTS`), and no-currency (`XXX`) codes.

```ts
import { Currency, InvalidCurrencyError } from "value-objects";

const currency = Currency.create(" usd ");

currency.reveal(); // "USD"
currency.toString(); // "USD"
currency.length; // 3
currency.equals(Currency.create("USD")); // true
```

Invalid input throws `InvalidCurrencyError`.

### MoneyAmount

`MoneyAmount` pairs an exact, signed monetary amount with a `Currency`. Amounts
are stored as integer minor units to avoid floating-point rounding errors and
may be supplied as numbers or decimal strings. The number of decimal places
follows the currency (0 for `JPY`, 2 for `USD`, 3 for `KWD`, 4 for `CLF`);
values with too many decimal places are rejected unless the extra digits are
zeros. Currencies without decimal minor units, such as `XAU` and `XXX`, are not
supported.

```ts
import { Currency, MoneyAmount } from "value-objects";

const price = MoneyAmount.create("19.99", "USD");

price.amount; // 19.99
price.minorUnits; // 1999
price.currency.reveal(); // "USD"
price.toString(); // "19.99 USD"
JSON.stringify(price); // {"amount":19.99,"currency":"USD"}

const fee = MoneyAmount.create("2.50", Currency.create("USD"));
price.add(fee).toString(); // "22.49 USD"
price.subtract(fee).toString(); // "17.49 USD"
price.multiply(2).toString(); // "39.98 USD"
```

`add()` and `subtract()` require the same currency. Invalid amounts, unsupported
currencies, mixed-currency operations, and overflow throw
`InvalidMoneyAmountError`. An invalid currency code string throws
`InvalidCurrencyError`.

### CountryCode

`CountryCode` holds an officially assigned ISO 3166-1 alpha-2 country code.
Input is trimmed and normalized to uppercase; malformed and unassigned codes
(such as `UK` or `XK`) are rejected.

```ts
import { CountryCode, InvalidCountryCodeError } from "value-objects";

const country = CountryCode.create(" us ");

country.reveal(); // "US"
country.toString(); // "US"
country.length; // 2
country.equals(CountryCode.create("US")); // true
```

Invalid input throws `InvalidCountryCodeError`.

### WebsiteUrl

`WebsiteUrl` holds a normalized absolute `http` or `https` URL with no embedded
credentials and a maximum length of 2048 characters. Input is trimmed and
parsed with the built-in `URL` parser: scheme and host are lowercased, default
ports are removed, and paths and queries are percent-encoded where necessary.

```ts
import { WebsiteUrl, InvalidWebsiteUrlError } from "value-objects";

const website = WebsiteUrl.create(" HTTPS://Example.COM:443/docs ");

website.reveal(); // "https://example.com/docs"
website.toString(); // "https://example.com/docs"
website.equals(WebsiteUrl.create("https://example.com/docs")); // true
```

Invalid input throws `InvalidWebsiteUrlError`.

### Locale

`Locale` holds a canonical BCP 47 language tag. Input is trimmed and
canonicalized with `Intl.getCanonicalLocales`; blank values, malformed tags,
and comma-separated lists of tags are rejected.

```ts
import { Locale, InvalidLocaleError } from "value-objects";

const locale = Locale.create(" pt-br ");

locale.reveal(); // "pt-BR"
locale.toString(); // "pt-BR"
locale.length; // 5
locale.equals(Locale.create("PT-BR")); // true
Locale.create("zh-hant-tw").reveal(); // "zh-Hant-TW"
```

Invalid input throws `InvalidLocaleError`.

### DateOfBirth

`DateOfBirth` holds a valid calendar date that is not in the future, stored at
UTC midnight and serialized as `YYYY-MM-DD`. It accepts a `Date` (using its UTC
calendar date) or a strict `YYYY-MM-DD` string; timestamps with a time component
are rejected. Future dates are compared with the current UTC date.

```ts
import { DateOfBirth, InvalidDateOfBirthError } from "value-objects";

const dateOfBirth = DateOfBirth.create(" 1990-01-31 ");

dateOfBirth.toString(); // "1990-01-31"
dateOfBirth.toJSON(); // "1990-01-31"
dateOfBirth.reveal(); // defensive copy of 1990-01-31T00:00:00.000Z
dateOfBirth.equals(DateOfBirth.create(new Date("1990-01-31T15:45:00.000Z"))); // true
```

Invalid or future input throws `InvalidDateOfBirthError`.

### CreatedAt / ModifiedAt

Timestamps accept a `Date`, an ISO-8601 string, or epoch milliseconds. They
must be valid and must not be in the future (a 5-minute clock-skew tolerance
is allowed). `ModifiedAt.create(value, createdAt)` additionally rejects
timestamps earlier than the given `CreatedAt`.

```ts
import {
  CreatedAt,
  ModifiedAt,
  InvalidCreatedAtError,
  InvalidModifiedAtError,
} from "value-objects";

const createdAt = CreatedAt.create("2020-01-01T00:00:00.000Z");
const modifiedAt = ModifiedAt.create("2020-01-02T00:00:00.000Z", createdAt);

createdAt.toString(); // "2020-01-01T00:00:00.000Z"
createdAt.toJSON(); // same ISO-8601 string
createdAt.reveal(); // a defensive copy of the underlying Date
createdAt.equals(CreatedAt.create(createdAt.reveal())); // true
```

`reveal()` returns a new `Date` each call, so mutating it cannot change the
value object. Invalid input throws `InvalidCreatedAtError` /
`InvalidModifiedAtError`.

## API

| Value object  | Factory                                                                | Methods                                                                                                                                        |
| ------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `Password`    | `create(plaintext): Promise<Password>`, `fromHash(hash): Password`     | `validate(plaintext): Promise<boolean>`, `equals(other)`, `toHash()`, `toString()`, `toJSON()`                                                 |
| `FirstName`   | `create(value): FirstName`                                             | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `LastName`    | `create(value): LastName`                                              | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `DisplayName` | `create(value): DisplayName`                                           | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `Username`    | `create(value): Username`                                              | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `Slug`        | `create(value): Slug`                                                  | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `PhoneNumber` | `create(value): PhoneNumber`                                           | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `Identifier`  | `create(value): Identifier`                                            | `equals(other)`, `reveal()`, `toString()`, `toJSON()`                                                                                          |
| `Currency`    | `create(value): Currency`                                              | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `MoneyAmount` | `create(amount, currency): MoneyAmount`                                | `amount`, `minorUnits`, `currency`, `equals(other)`, `add(other)`, `subtract(other)`, `multiply(factor)`, `reveal()`, `toString()`, `toJSON()` |
| `CountryCode` | `create(value): CountryCode`                                           | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `WebsiteUrl`  | `create(value): WebsiteUrl`                                            | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `Locale`      | `create(value): Locale`                                                | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                                                                |
| `DateOfBirth` | `create(value): DateOfBirth`                                           | `equals(other)`, `reveal()`, `toString()`, `toJSON()`                                                                                          |
| `CreatedAt`   | `create(value): CreatedAt`, `now(): CreatedAt`                         | `equals(other)`, `reveal()`, `toString()`, `toJSON()`                                                                                          |
| `ModifiedAt`  | `create(value, notBefore?): ModifiedAt`, `now(notBefore?): ModifiedAt` | `equals(other)`, `reveal()`, `toString()`, `toJSON()`                                                                                          |

Exported errors: `InvalidPasswordError`, `InvalidPasswordHashError`,
`InvalidFirstNameError`, `InvalidLastNameError`, `InvalidDisplayNameError`,
`InvalidUsernameError`, `InvalidSlugError`, `InvalidPhoneNumberError`,
`InvalidIdentifierError`, `InvalidCurrencyError`, `InvalidMoneyAmountError`,
`InvalidCountryCodeError`, `InvalidWebsiteUrlError`, `InvalidLocaleError`,
`InvalidDateOfBirthError`, `InvalidCreatedAtError`, `InvalidModifiedAtError`.

## Project structure

```
src/
  index.ts        public exports
  password.ts     Password + error classes
  first-name.ts   FirstName + error class
  last-name.ts    LastName + error class
  display-name.ts DisplayName + error class
  username.ts     Username + error class
  slug.ts         Slug + error class
  phone-number.ts PhoneNumber + error class
  identifier.ts   Identifier + error class
  currency.ts     Currency + error class
  money-amount.ts MoneyAmount + error class
  country-code.ts CountryCode + error class
  website-url.ts  WebsiteUrl + error class
  locale.ts       Locale + error class
  date-of-birth.ts DateOfBirth + error class
  created-at.ts   CreatedAt + error class
  modified-at.ts  ModifiedAt + error class
test/
  value-objects.test.mjs  node:test suite against dist/
```

See `AGENTS.md` for conventions when adding new value objects.
