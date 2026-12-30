const MAX_LENGTH = 100;

/**
 * Thrown when a last name does not satisfy the last name policy.
 *
 * @see {@link LastName.create}
 */
export class InvalidLastNameError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidLastNameError";
  }
}

/**
 * LastName value object.
 *
 * @remarks
 * Guarantees that an instance always holds a validated, trimmed last name.
 * The last name must not be blank, must be at most 100 characters long, and
 * must not contain control or format characters.
 *
 * @example
 * ```ts
 * const lastName = LastName.create("  Lovelace  ");
 * lastName.reveal(); // "Lovelace"
 * ```
 */
export class LastName {
  private constructor(private readonly raw: string) {}

  /**
   * Validates and trims a last name.
   *
   * @param value - The last name to validate.
   * @returns The validated last name value object.
   * @throws {@link InvalidLastNameError} If the last name violates the policy.
   *
   * @example
   * ```ts
   * const lastName = LastName.create("Lovelace");
   * ```
   */
  static create(value: string): LastName {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidLastNameError("Last name must not be blank");
    }

    if (trimmed.length > MAX_LENGTH) {
      throw new InvalidLastNameError(
        `Last name must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (/[\p{Cc}\p{Cf}]/u.test(trimmed)) {
      throw new InvalidLastNameError(
        "Last name must not contain control characters",
      );
    }

    return new LastName(trimmed);
  }

  /**
   * Compares this last name with another by value.
   *
   * @param other - The last name value object to compare with.
   * @returns `true` if both instances hold the same name, otherwise `false`.
   */
  equals(other: LastName): boolean {
    return this.raw === other.raw;
  }

  /**
   * The length of the last name in characters.
   *
   * @returns The number of characters in the trimmed last name.
   */
  get length(): number {
    return this.raw.length;
  }

  /**
   * Returns the last name.
   *
   * @returns The validated, trimmed last name.
   */
  reveal(): string {
    return this.raw;
  }

  /**
   * Returns the last name.
   *
   * @returns The validated, trimmed last name.
   */
  toString(): string {
    return this.raw;
  }

  /**
   * Returns the last name for `JSON.stringify`.
   *
   * @returns The validated, trimmed last name.
   */
  toJSON(): string {
    return this.raw;
  }
}
