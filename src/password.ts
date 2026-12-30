import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

const MIN_LENGTH = 8;
const MAX_LENGTH = 128;

const ALGORITHM = "scrypt";
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SALT_BYTES = 16;
const KEY_BYTES = 64;

/**
 * Thrown when a plaintext password does not satisfy the password policy.
 *
 * @see {@link Password.create}
 */
export class InvalidPasswordError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidPasswordError";
  }
}

/**
 * Thrown when a stored password hash is malformed, uses an unsupported
 * algorithm, or contains unsafe parameters.
 *
 * @see {@link Password.fromHash}
 */
export class InvalidPasswordHashError extends Error {
  /**
   * @param message - Description of why the hash was rejected.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidPasswordHashError";
  }
}

interface ParsedHash {
  readonly N: number;
  readonly r: number;
  readonly p: number;
  readonly salt: Buffer;
  readonly key: Buffer;
}

/**
 * Promisified wrapper around `crypto.scrypt`.
 *
 * @param plaintext - The password to derive a key from.
 * @param salt - The salt used for derivation.
 * @param keyLength - The desired key length in bytes.
 * @param options - scrypt cost parameters.
 * @returns The derived key.
 */
function deriveKey(
  plaintext: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(plaintext, salt, keyLength, options, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });
}

/**
 * Parses a positive safe integer from a hash parameter.
 *
 * @param raw - The raw parameter string.
 * @param name - Human-readable parameter name used in error messages.
 * @returns The parsed integer.
 * @throws {@link InvalidPasswordHashError} If the value is missing or invalid.
 */
function parsePositiveInt(raw: string | undefined, name: string): number {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    throw new InvalidPasswordHashError(`Invalid ${name} in password hash`);
  }

  const value = Number(raw);

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new InvalidPasswordHashError(`Invalid ${name} in password hash`);
  }

  return value;
}

/**
 * Parses and validates a stored password hash.
 *
 * @param hash - The stored hash in `scrypt$N$r$p$salt$key` format.
 * @returns The parsed parameters, salt, and derived key.
 * @throws {@link InvalidPasswordHashError} If the hash is malformed,
 * uses an unsupported algorithm, or contains unsafe parameters.
 */
function parseHash(hash: string): ParsedHash {
  const parts = hash.split("$");

  if (parts.length !== 6) {
    throw new InvalidPasswordHashError("Malformed password hash");
  }

  const [algorithm, nRaw, rRaw, pRaw, saltB64, keyB64] = parts;

  if (algorithm !== ALGORITHM) {
    throw new InvalidPasswordHashError(
      `Unsupported password hash algorithm: ${String(algorithm)}`,
    );
  }

  const N = parsePositiveInt(nRaw, "cost");
  const r = parsePositiveInt(rRaw, "block size");
  const p = parsePositiveInt(pRaw, "parallelization");

  if ((N & (N - 1)) !== 0) {
    throw new InvalidPasswordHashError(
      "Invalid cost in password hash: must be a power of two",
    );
  }

  const salt = Buffer.from(saltB64 ?? "", "base64");
  const key = Buffer.from(keyB64 ?? "", "base64");

  if (salt.length < SALT_BYTES) {
    throw new InvalidPasswordHashError("Invalid salt in password hash");
  }

  if (key.length < 16) {
    throw new InvalidPasswordHashError("Invalid key in password hash");
  }

  return { N, r, p, salt, key };
}

/**
 * Password value object.
 *
 * @remarks
 * Holds a self-describing scrypt hash in the form
 * `scrypt$N$r$p$salt$key` and validates plaintext passwords against it.
 * The plaintext password is never stored.
 *
 * The constructor is private, so an instance can only be obtained through
 * {@link Password.create} (from plaintext) or {@link Password.fromHash}
 * (from a stored hash), which guarantees the value object is always valid.
 *
 * `toString()` and `toJSON()` redact the hash so it cannot leak through
 * logging or serialization; use {@link Password.toHash} to read it for
 * persistence.
 *
 * @example
 * ```ts
 * // Creating a password from plaintext (e.g. sign-up)
 * const password = await Password.create("s3cret-pass");
 * const hash = password.toHash(); // persist this
 *
 * // Rehydrating and validating a login attempt
 * const stored = Password.fromHash(hash);
 * await stored.validate("s3cret-pass"); // true
 * await stored.validate("wrong-pass");  // false
 * ```
 */
export class Password {
  private constructor(
    private readonly hash: string,
    private readonly parsed: ParsedHash,
  ) {}

  /**
   * Validates a plaintext password against the password policy and
   * returns a new value object holding its scrypt hash.
   *
   * @remarks
   * The password must be 8 to 128 characters long and must not be blank.
   * A fresh random 16-byte salt is generated for every call, so hashing
   * the same plaintext twice yields different hashes.
   *
   * @param plaintext - The plaintext password to validate and hash.
   * @returns A promise resolving to the hashed password value object.
   * @throws {@link InvalidPasswordError} If the password violates the policy.
   *
   * @example
   * ```ts
   * try {
   *   const password = await Password.create("s3cret-pass");
   *   const hash = password.toHash();
   * } catch (error) {
   *   if (error instanceof InvalidPasswordError) {
   *     // handle policy violation
   *   }
   * }
   * ```
   */
  static async create(plaintext: string): Promise<Password> {
    if (plaintext.length < MIN_LENGTH) {
      throw new InvalidPasswordError(
        `Password must be at least ${MIN_LENGTH} characters long`,
      );
    }

    if (plaintext.length > MAX_LENGTH) {
      throw new InvalidPasswordError(
        `Password must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (plaintext.trim().length === 0) {
      throw new InvalidPasswordError("Password must not be blank");
    }

    const salt = randomBytes(SALT_BYTES);
    const key = await deriveKey(plaintext, salt, KEY_BYTES, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });

    const hash = [
      ALGORITHM,
      SCRYPT_N,
      SCRYPT_R,
      SCRYPT_P,
      salt.toString("base64"),
      key.toString("base64"),
    ].join("$");

    return new Password(hash, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      salt,
      key,
    });
  }

  /**
   * Rehydrates a password value object from a stored hash.
   *
   * @remarks
   * The hash must be in the format produced by {@link Password.create},
   * i.e. `scrypt$N$r$p$salt$key` with a supported algorithm, positive
   * parameters, a power-of-two cost, a salt of at least 16 bytes, and a
   * key of at least 16 bytes.
   *
   * @param hash - The stored password hash.
   * @returns The password value object for the given hash.
   * @throws {@link InvalidPasswordHashError} If the hash is malformed,
   * uses an unsupported algorithm, or contains unsafe parameters.
   *
   * @example
   * ```ts
   * const stored = Password.fromHash(user.passwordHash);
   * ```
   */
  static fromHash(hash: string): Password {
    return new Password(hash, parseHash(hash));
  }

  /**
   * Checks whether a plaintext password matches the stored hash.
   *
   * @remarks
   * The key is re-derived with the parameters embedded in the stored hash
   * and compared in constant time. Empty input or input longer than 128
   * characters returns `false` without hashing.
   *
   * @param plaintext - The plaintext password to check.
   * @returns A promise resolving to `true` if the plaintext matches the
   * stored hash, otherwise `false`.
   *
   * @example
   * ```ts
   * const stored = Password.fromHash(user.passwordHash);
   * const isValid = await stored.validate(input.password);
   * ```
   */
  async validate(plaintext: string): Promise<boolean> {
    if (plaintext.length === 0 || plaintext.length > MAX_LENGTH) {
      return false;
    }

    const { N, r, p, salt, key } = this.parsed;
    const derived = await deriveKey(plaintext, salt, key.length, { N, r, p });

    return timingSafeEqual(derived, key);
  }

  /**
   * Compares this password with another by their stored hashes.
   *
   * @remarks
   * Two instances are equal when they hold the exact same hash string.
   * Because {@link Password.create} uses a random salt, hashing the same
   * plaintext twice produces different hashes; use
   * {@link Password.validate} to check a plaintext password instead.
   *
   * @param other - The password value object to compare with.
   * @returns `true` if both instances hold the same hash, otherwise `false`.
   */
  equals(other: Password): boolean {
    return this.hash === other.hash;
  }

  /**
   * Returns the stored password hash.
   *
   * @remarks
   * Use this to persist the password. The returned value is the
   * self-describing hash string, not the plaintext password.
   *
   * @returns The stored hash in `scrypt$N$r$p$salt$key` format.
   *
   * @example
   * ```ts
   * await db.users.update(userId, { passwordHash: password.toHash() });
   * ```
   */
  toHash(): string {
    return this.hash;
  }

  /**
   * Returns a masked representation of the password, safe for logging.
   *
   * @returns Always `"Password(********)"`.
   */
  toString(): string {
    return "Password(********)";
  }

  /**
   * Returns a redacted representation used by `JSON.stringify`.
   *
   * @returns Always `"[REDACTED]"`.
   */
  toJSON(): string {
    return "[REDACTED]";
  }
}
