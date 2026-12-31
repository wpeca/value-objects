# AGENTS.md

Guidance for coding agents working in this repository.

## Project

A small, private TypeScript package (pnpm, ESM) containing domain value objects:
`FirstName`, `LastName`, `DisplayName`, `Username`, `Slug`, `PhoneNumber`,
`Identifier`, `Currency`, `MoneyAmount`, `CountryCode`, `WebsiteUrl`, `Locale`,
`DateOfBirth`, `Password`, `CreatedAt`, and `ModifiedAt`. No runtime
dependencies; Node built-ins only (`node:crypto`, `URL`,
`Intl.getCanonicalLocales`).

## Commands

Run from the repository root:

| Command          | Purpose                                                         |
| ---------------- | --------------------------------------------------------------- |
| `pnpm install`   | Install dev dependencies                                        |
| `pnpm build`     | Compile `src/` to `dist/` with declarations and source maps     |
| `pnpm typecheck` | Type-check without emitting                                     |
| `pnpm test`      | Build, then run the test suite with Node's built-in test runner |

Tests live in `test/*.test.mjs` and import from `../dist/index.js`, so `pnpm test`
always builds first. Add tests for new behavior there.

CI (`.github/workflows/ci.yml`) runs `pnpm install --frozen-lockfile`,
`pnpm typecheck`, and `pnpm test` on pushes to `main` and on pull requests.

## Layout

```
src/
  index.ts       Public exports (value objects + error classes)
  password.ts    Password, InvalidPasswordError, InvalidPasswordHashError
  first-name.ts  FirstName, InvalidFirstNameError
  last-name.ts   LastName, InvalidLastNameError
  display-name.ts DisplayName, InvalidDisplayNameError
  username.ts    Username, InvalidUsernameError
  slug.ts        Slug, InvalidSlugError
  phone-number.ts PhoneNumber, InvalidPhoneNumberError
  identifier.ts  Identifier, InvalidIdentifierError
  currency.ts    Currency, InvalidCurrencyError
  money-amount.ts MoneyAmount, InvalidMoneyAmountError
  country-code.ts CountryCode, InvalidCountryCodeError
  website-url.ts WebsiteUrl, InvalidWebsiteUrlError
  locale.ts      Locale, InvalidLocaleError
  date-of-birth.ts DateOfBirth, InvalidDateOfBirthError
  created-at.ts  CreatedAt, InvalidCreatedAtError
  modified-at.ts ModifiedAt, InvalidModifiedAtError
test/
  value-objects.test.mjs  node:test suite against dist/
.github/
  workflows/ci.yml        Typecheck + test CI workflow
```

`dist/` is generated and git-ignored. Never edit it by hand.

## Conventions

- **TypeScript strictness**: `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `NodeNext` modules.
  Relative imports must use the `.js` extension (e.g. `./password.js`).
- **Value object pattern** (follow it for every new value object):
  - `private constructor` so instances can only be built through validated
    static factories.
  - A static factory (`create`, plus `fromHash` for `Password`) that validates
    input and throws a dedicated `Invalid<Name>Error` (or
    `InvalidPasswordHashError` for stored hashes) on failure.
  - `equals(other)` for value equality, `length` where meaningful.
  - A dedicated error class extending `Error` with `this.name` set.
  - No mutators; all fields `private readonly`.
- **Password specifics**:
  - `Password` holds a scrypt hash (`scrypt$N$r$p$salt$key`), never plaintext.
  - `create(plaintext)` is async, enforces policy (8–128 chars, non-blank),
    uses a random 16-byte salt, and returns a `Password`.
  - `fromHash(hash)` is sync and validates hash format/parameters.
  - `validate(plaintext)` is async, re-derives the key from the stored
    parameters and compares with `timingSafeEqual`. Returns `false` for
    wrong, empty, or over-long input; does not throw for mismatches.
  - `toHash()` exposes the hash for persistence. `toString()` and `toJSON()`
    redact it on purpose — do not change them to return the hash.
  - `equals()` compares hashes, not plaintexts (salted hashes differ per call).
- **Name specifics**: input is trimmed before validation; blank, over the
  limit (100 chars for `FirstName`/`LastName`, 50 for `DisplayName`), or
  control/format characters are rejected. `reveal()`, `toString()`, and
  `toJSON()` return the name.
- **Username specifics**: input is trimmed and lowercased, then must be 3–30
  characters long and match `[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?` (letters,
  digits, dots, hyphens, underscores; alphanumeric at both ends). Internal
  whitespace and non-ASCII characters are rejected. `reveal()`, `toString()`,
  and `toJSON()` return the lowercase username.
- **PhoneNumber specifics**: input is trimmed and stripped of spaces,
  hyphens, parentheses, and dots, then must match E.164
  (`+[1-9]\d{6,14}`, 7–15 digits). `reveal()`, `toString()`, and `toJSON()`
  return the normalized number.
- **Identifier specifics**: accepts a number or decimal-digit string;
  stores a non-negative safe integer (zero allowed). Rejects negatives,
  fractions, unsafe integers, and non-numeric strings. `reveal()` and
  `toJSON()` return the number; `toString()` returns the decimal string.
- **Currency specifics**: input is trimmed and must be an active ISO 4217
  three-letter code (including fund, precious-metal, `XTS`, and `XXX` special
  codes); it is normalized to uppercase and unknown codes are rejected.
  `length` is always 3; `reveal()`, `toString()`, and `toJSON()` return the
  uppercase code.
- **MoneyAmount specifics**: pairs a `Currency` with a signed amount stored as
  an exact safe integer in minor units. Accepts a number or decimal string;
  decimal places follow the currency (0, 2, 3, or 4), and excess non-zero
  decimals are rejected. Currencies without decimal minor units (metals,
  funds, `XTS`, `XXX`) are rejected. Supports `equals`, same-currency `add`
  and `subtract`, and `multiply` (rounding halves away from zero). Exposes
  `amount`, `minorUnits`, and `currency`; `toJSON()` returns
  `{ amount, currency }`.
- **CountryCode specifics**: input is trimmed, must be a two-letter code, and
  is normalized to uppercase. Only officially assigned ISO 3166-1 alpha-2
  codes (249) are accepted. `length` is always 2; `reveal()`, `toString()`,
  and `toJSON()` return the uppercase code.
- **WebsiteUrl specifics**: input is trimmed, must be at most 2048 characters,
  contain no control characters, and parse as an absolute `http` or `https`
  URL with no embedded credentials. Stores the `URL`-normalized `href`
  (lowercased scheme/host, default port removed, percent-encoded path).
  `reveal()`, `toString()`, and `toJSON()` return the normalized URL.
- **Locale specifics**: input is trimmed and must be a single BCP 47 tag;
  canonicalized via `Intl.getCanonicalLocales` (rejects blank, malformed, and
  comma-separated tags). `reveal()`, `toString()`, and `toJSON()` return the
  canonical tag.
- **DateOfBirth specifics**: accepts a `Date` (using its UTC calendar date) or
  a strict `YYYY-MM-DD` string; rejects invalid dates, timestamps with a time
  component, and dates after the current UTC date. Stored at UTC midnight;
  `reveal()` returns a defensive `Date` copy; `toString()` and `toJSON()`
  return `YYYY-MM-DD`.
- **Slug specifics**: input is trimmed and lowercased; must be non-blank, at
  most 100 characters, and match `[a-z0-9]+(?:-[a-z0-9]+)*` (ASCII letters
  and digits, single hyphen separators). `reveal()`, `toString()`, and
  `toJSON()` return the lowercase slug.
- **Timestamp specifics**: `CreatedAt` and `ModifiedAt` accept a `Date`,
  ISO-8601 string, or epoch milliseconds; reject invalid dates and timestamps
  more than 5 minutes in the future. `ModifiedAt.create(value, notBefore?)`
  also rejects timestamps earlier than the given `CreatedAt`. Values are
  immutable — `reveal()` returns a defensive copy of the `Date`; `toString()`
  and `toJSON()` return ISO-8601 strings. `now()` factories exist on both.
- **Public API**: every value object and error class must be re-exported from
  `src/index.ts`.
- **Docs**: public classes and methods carry TSDoc (`@remarks`, `@param`,
  `@returns`, `@throws`, `@example`). Keep docs in sync with behavior.
- **Error handling style**: narrow with `instanceof`, rethrow unknown errors.

## Commit messages

After finishing a change, always include a suggested git commit message in
your response, even if the user did not explicitly ask for one. Use
[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>: <short summary>

- <what changed>
- <why / notable details>
```

- Types: `feat` (new value object or capability), `fix`, `chore` (tooling,
  config, renames), `docs`, `test`, `refactor`.
- Keep the summary imperative and under ~72 characters.
- List the user-visible changes as bullets, one per line.
- Do not commit unless the user asks; just provide the message.

## Checklist for changes

1. Implement or update the value object and its error class.
2. Export it from `src/index.ts`.
3. Add or update TSDoc.
4. Add or update tests in `test/`.
5. Run `pnpm typecheck` and `pnpm test`.
6. Provide a suggested commit message in the response.
