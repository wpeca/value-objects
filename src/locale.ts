/**
 * Thrown when a locale does not satisfy the locale policy.
 *
 * @see {@link Locale.create}
 */
export class InvalidLocaleError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidLocaleError";
  }
}

/**
 * Locale value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid, canonical BCP 47 language
 * tag (e.g. `en-US`, `pt-BR`, or `zh-Hant-TW`). Input is trimmed and
 * canonicalized with `Intl.getCanonicalLocales`, which normalizes casing and
 * deprecated subtags. Blank values, malformed tags, and comma-separated lists
 * of multiple tags are rejected.
 *
 * @example
 * ```ts
 * const locale = Locale.create("pt-br");
 * locale.reveal(); // "pt-BR"
 * ```
 */
export class Locale {
  private constructor(private readonly tag: string) {}

  /**
   * Validates and canonicalizes a BCP 47 language tag.
   *
   * @param value - The locale tag to validate.
   * @returns The validated, canonical locale value object.
   * @throws {@link InvalidLocaleError} If the tag is blank, malformed, or
   * contains more than one locale.
   *
   * @example
   * ```ts
   * const locale = Locale.create("en-us");
   * locale.reveal(); // "en-US"
   * ```
   */
  static create(value: string): Locale {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidLocaleError("Locale must not be blank");
    }

    let canonicalLocales: string[];

    try {
      canonicalLocales = Intl.getCanonicalLocales(trimmed);
    } catch (error) {
      if (error instanceof RangeError) {
        throw new InvalidLocaleError(
          "Locale must be a valid BCP 47 language tag",
        );
      }

      throw error;
    }

    const [canonical] = canonicalLocales;

    if (canonicalLocales.length !== 1 || canonical === undefined) {
      throw new InvalidLocaleError(
        "Locale must contain exactly one BCP 47 language tag",
      );
    }

    return new Locale(canonical);
  }

  /**
   * Compares this locale with another by canonical tag.
   *
   * @param other - The locale value object to compare with.
   * @returns `true` if both instances hold the same canonical tag, otherwise
   * `false`.
   */
  equals(other: Locale): boolean {
    return this.tag === other.tag;
  }

  /**
   * The length of the canonical locale tag in characters.
   *
   * @returns The number of characters in the canonical BCP 47 tag.
   */
  get length(): number {
    return this.tag.length;
  }

  /**
   * Returns the canonical locale tag.
   *
   * @returns The canonical BCP 47 language tag, e.g. `"en-US"`.
   */
  reveal(): string {
    return this.tag;
  }

  /**
   * Returns the canonical locale tag.
   *
   * @returns The canonical BCP 47 language tag, e.g. `"en-US"`.
   */
  toString(): string {
    return this.tag;
  }

  /**
   * Returns the canonical locale tag for `JSON.stringify`.
   *
   * @returns The canonical BCP 47 language tag, e.g. `"en-US"`.
   */
  toJSON(): string {
    return this.tag;
  }
}
