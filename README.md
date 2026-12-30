# identity-value-objects

Small TypeScript package of domain value objects: `Password`, `FirstName`,
`LastName`, and `DisplayName`. Zero runtime dependencies — password hashing
uses Node's built-in `node:crypto` (scrypt).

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
} from "identity-value-objects";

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
} from "identity-value-objects";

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

## API

| Value object | Factory                                                            | Methods                                                                                        |
| ------------ | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `Password`   | `create(plaintext): Promise<Password>`, `fromHash(hash): Password` | `validate(plaintext): Promise<boolean>`, `equals(other)`, `toHash()`, `toString()`, `toJSON()` |
| `FirstName`  | `create(value): FirstName`                                         | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                |
| `LastName`   | `create(value): LastName`                                          | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                |
| `DisplayName` | `create(value): DisplayName`                                      | `equals(other)`, `length`, `reveal()`, `toString()`, `toJSON()`                                |

Exported errors: `InvalidPasswordError`, `InvalidPasswordHashError`,
`InvalidFirstNameError`, `InvalidLastNameError`, `InvalidDisplayNameError`.

## Project structure

```
src/
  index.ts        public exports
  password.ts     Password + error classes
  first-name.ts   FirstName + error class
  last-name.ts    LastName + error class
  display-name.ts DisplayName + error class
test/
  value-objects.test.mjs  node:test suite against dist/
.github/
  workflows/ci.yml        typecheck + test on push to main and pull requests
```

See `AGENTS.md` for conventions when adding new value objects.
