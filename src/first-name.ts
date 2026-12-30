const MAX_LENGTH = 100;

/**
 * Thrown when a first name does not satisfy the first name policy.
 *
 * @see {@link FirstName.create}
 */
export class InvalidFirstNameError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidFirstNameError";
  }
}

/**
 * FirstName value object.
 *
 * @remarks
 * Guarantees that an instance always holds a validated, trimmed first name.
 * The first name must not be blank, must be at most 100 characters long, and
 * must not contain control or format characters.
 *
 * @example
 * ```ts
 * const firstName = FirstName.create("  Ada  ");
 * firstName.reveal(); // "Ada"
 * ```
 */
export class FirstName {
  private constructor(private readonly raw: string) {}

  /**
   * Validates and trims a first name.
   *
   * @param value - The first name to validate.
   * @returns The validated first name value object.
   * @throws {@link InvalidFirstNameError} If the first name violates the
   * policy.
   *
   * @example
   * ```ts
   * const firstName = FirstName.create("Ada");
   * ```
   */
  static create(value: string): FirstName {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidFirstNameError("First name must not be blank");
    }

    if (trimmed.length > MAX_LENGTH) {
      throw new InvalidFirstNameError(
        `First name must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (/[\p{Cc}\p{Cf}]/u.test(trimmed)) {
      throw new InvalidFirstNameError(
        "First name must not contain control characters",
      );
    }

    return new FirstName(trimmed);
  }

  /**
   * Compares this first name with another by value.
   *
   * @param other - The first name value object to compare with.
   * @returns `true` if both instances hold the same name, otherwise `false`.
   */
  equals(other: FirstName): boolean {
    return this.raw === other.raw;
  }

  /**
   * The length of the first name in characters.
   *
   * @returns The number of characters in the trimmed first name.
   */
  get length(): number {
    return this.raw.length;
  }

  /**
   * Returns the first name.
   *
   * @returns The validated, trimmed first name.
   */
  reveal(): string {
    return this.raw;
  }

  /**
   * Returns the first name.
   *
   * @returns The validated, trimmed first name.
   */
  toString(): string {
    return this.raw;
  }

  /**
   * Returns the first name for `JSON.stringify`.
   *
   * @returns The validated, trimmed first name.
   */
  toJSON(): string {
    return this.raw;
  }
}
