const MAX_LENGTH = 100;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Thrown when a slug does not satisfy the slug policy.
 *
 * @see {@link Slug.create}
 */
export class InvalidSlugError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidSlugError";
  }
}

/**
 * Slug value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid, lowercase URL slug of at
 * most 100 characters. Input is trimmed and lowercased before validation.
 * Slugs may contain ASCII letters and digits, with words separated by single
 * hyphens; leading, trailing, and consecutive hyphens are rejected, as are
 * spaces and other characters.
 *
 * @example
 * ```ts
 * const slug = Slug.create("  Hello-World  ");
 * slug.reveal(); // "hello-world"
 * ```
 */
export class Slug {
  private constructor(private readonly value: string) {}

  /**
   * Validates and normalizes a slug.
   *
   * @param value - The slug to validate.
   * @returns The validated slug value object in lowercase.
   * @throws {@link InvalidSlugError} If the slug is blank, longer than 100
   * characters, or contains disallowed characters or hyphen placement.
   *
   * @example
   * ```ts
   * const slug = Slug.create("hello-world");
   * slug.reveal(); // "hello-world"
   * ```
   */
  static create(value: string): Slug {
    const normalized = value.trim().toLowerCase();

    if (normalized.length === 0) {
      throw new InvalidSlugError("Slug must not be blank");
    }

    if (normalized.length > MAX_LENGTH) {
      throw new InvalidSlugError(
        `Slug must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (!SLUG_PATTERN.test(normalized)) {
      throw new InvalidSlugError(
        "Slug must contain only letters and numbers separated by single hyphens",
      );
    }

    return new Slug(normalized);
  }

  /**
   * Compares this slug with another by value.
   *
   * @param other - The slug value object to compare with.
   * @returns `true` if both instances hold the same slug, otherwise `false`.
   */
  equals(other: Slug): boolean {
    return this.value === other.value;
  }

  /**
   * The length of the slug in characters.
   *
   * @returns The number of characters in the lowercase slug.
   */
  get length(): number {
    return this.value.length;
  }

  /**
   * Returns the normalized slug.
   *
   * @returns The validated, lowercase slug.
   */
  reveal(): string {
    return this.value;
  }

  /**
   * Returns the normalized slug.
   *
   * @returns The validated, lowercase slug.
   */
  toString(): string {
    return this.value;
  }

  /**
   * Returns the normalized slug for `JSON.stringify`.
   *
   * @returns The validated, lowercase slug.
   */
  toJSON(): string {
    return this.value;
  }
}
