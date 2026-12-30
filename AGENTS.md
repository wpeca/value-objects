# AGENTS.md

Guidance for coding agents working in this repository.

## Project

A small, private TypeScript package (pnpm, ESM) containing domain value objects:
`FirstName`, `LastName`, `DisplayName`, `Password`, `CreatedAt`, and
`ModifiedAt`. No runtime dependencies; Node built-ins only (`node:crypto`).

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

## Checklist for changes

1. Implement or update the value object and its error class.
2. Export it from `src/index.ts`.
3. Add or update TSDoc.
4. Add or update tests in `test/`.
5. Run `pnpm typecheck` and `pnpm test`.
