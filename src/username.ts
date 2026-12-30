const MIN_LENGTH = 3;
const MAX_LENGTH = 30;

const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/;

/**
 * Thrown when a username does not satisfy the username policy.
 *
 * @see {@link Username.create}
 */
export class InvalidUsernameError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidUsernameError";
  }
}

/**
 * Username value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid, lowercase username
 * between 3 and 30 characters long. Input is trimmed and lowercased before
 * validation, so usernames compare case-insensitively. A username may contain
 * ASCII letters, digits, dots, hyphens, and underscores, and must start and
 * end with a letter or digit.
 *
 * @example
 * ```ts
 * const username = Username.create("  Ada_Lovelace  ");
 * username.reveal(); // "ada_lovelace"
 * ```
 */
export class Username {
  private constructor(private readonly value: string) {}

  /**
   * Validates and normalizes a username.
   *
   * @param value - The username to validate.
   * @returns The validated username value object in lowercase.
   * @throws {@link InvalidUsernameError} If the username is blank, shorter
   * than 3 or longer than 30 characters, contains disallowed characters, or
   * does not start and end with a letter or digit.
   *
   * @example
   * ```ts
   * const username = Username.create("ada.lovelace");
   * username.reveal(); // "ada.lovelace"
   * ```
   */
  static create(value: string): Username {
    const normalized = value.trim().toLowerCase();

    if (normalized.length === 0) {
      throw new InvalidUsernameError("Username must not be blank");
    }

    if (normalized.length < MIN_LENGTH) {
      throw new InvalidUsernameError(
        `Username must be at least ${MIN_LENGTH} characters long`,
      );
    }

    if (normalized.length > MAX_LENGTH) {
      throw new InvalidUsernameError(
        `Username must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (!USERNAME_PATTERN.test(normalized)) {
      throw new InvalidUsernameError(
        "Username must contain only letters, numbers, dots, hyphens, and underscores, and must start and end with a letter or number",
      );
    }

    return new Username(normalized);
  }

  /**
   * Compares this username with another by value.
   *
   * @param other - The username value object to compare with.
   * @returns `true` if both instances hold the same username, otherwise `false`.
   */
  equals(other: Username): boolean {
    return this.value === other.value;
  }

  /**
   * The length of the username in characters.
   *
   * @returns The number of characters in the lowercase username.
   */
  get length(): number {
    return this.value.length;
  }

  /**
   * Returns the normalized username.
   *
   * @returns The validated, lowercase username.
   */
  reveal(): string {
    return this.value;
  }

  /**
   * Returns the normalized username.
   *
   * @returns The validated, lowercase username.
   */
  toString(): string {
    return this.value;
  }

  /**
   * Returns the normalized username for `JSON.stringify`.
   *
   * @returns The validated, lowercase username.
   */
  toJSON(): string {
    return this.value;
  }
}
