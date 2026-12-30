const MAX_LENGTH = 50;

/**
 * Thrown when a display name does not satisfy the display name policy.
 *
 * @see {@link DisplayName.create}
 */
export class InvalidDisplayNameError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidDisplayNameError";
  }
}

/**
 * DisplayName value object.
 *
 * @remarks
 * Guarantees that an instance always holds a validated, trimmed display name.
 * The display name must not be blank, must be at most 50 characters long,
 * and must not contain control or format characters.
 *
 * @example
 * ```ts
 * const displayName = DisplayName.create("  Ada  ");
 * displayName.reveal(); // "Ada"
 * ```
 */
export class DisplayName {
  private constructor(private readonly raw: string) {}

  /**
   * Validates and trims a display name.
   *
   * @param value - The display name to validate.
   * @returns The validated display name value object.
   * @throws {@link InvalidDisplayNameError} If the display name violates the
   * policy.
   *
   * @example
   * ```ts
   * const displayName = DisplayName.create("Ada Lovelace");
   * ```
   */
  static create(value: string): DisplayName {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidDisplayNameError("Display name must not be blank");
    }

    if (trimmed.length > MAX_LENGTH) {
      throw new InvalidDisplayNameError(
        `Display name must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (/[\p{Cc}\p{Cf}]/u.test(trimmed)) {
      throw new InvalidDisplayNameError(
        "Display name must not contain control characters",
      );
    }

    return new DisplayName(trimmed);
  }

  /**
   * Compares this display name with another by value.
   *
   * @param other - The display name value object to compare with.
   * @returns `true` if both instances hold the same name, otherwise `false`.
   */
  equals(other: DisplayName): boolean {
    return this.raw === other.raw;
  }

  /**
   * The length of the display name in characters.
   *
   * @returns The number of characters in the trimmed display name.
   */
  get length(): number {
    return this.raw.length;
  }

  /**
   * Returns the display name.
   *
   * @returns The validated, trimmed display name.
   */
  reveal(): string {
    return this.raw;
  }

  /**
   * Returns the display name.
   *
   * @returns The validated, trimmed display name.
   */
  toString(): string {
    return this.raw;
  }

  /**
   * Returns the display name for `JSON.stringify`.
   *
   * @returns The validated, trimmed display name.
   */
  toJSON(): string {
    return this.raw;
  }
}
