const MAX_LENGTH = 2048;

const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);
const CONTROL_PATTERN = /[\p{Cc}\p{Cf}]/u;

/**
 * Thrown when a website URL does not satisfy the website URL policy.
 *
 * @see {@link WebsiteUrl.create}
 */
export class InvalidWebsiteUrlError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidWebsiteUrlError";
  }
}

/**
 * WebsiteUrl value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid, normalized absolute
 * `http` or `https` URL with no embedded credentials and at most 2048
 * characters. Input is trimmed and parsed with the built-in `URL` parser, so
 * the scheme and host are lowercased, default ports are removed, and paths are
 * percent-encoded. For example, `https://Example.COM` is stored as
 * `https://example.com/`.
 *
 * @example
 * ```ts
 * const website = WebsiteUrl.create("https://Example.COM/docs");
 * website.reveal(); // "https://example.com/docs"
 * ```
 */
export class WebsiteUrl {
  private constructor(private readonly value: string) {}

  /**
   * Validates and normalizes an absolute website URL.
   *
   * @param value - The URL to validate.
   * @returns The validated website URL value object in normalized form.
   * @throws {@link InvalidWebsiteUrlError} If the URL is blank, too long,
   * malformed, uses a scheme other than `http` or `https`, or contains
   * credentials.
   *
   * @example
   * ```ts
   * const website = WebsiteUrl.create("https://example.com");
   * website.reveal(); // "https://example.com/"
   * ```
   */
  static create(value: string): WebsiteUrl {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidWebsiteUrlError("Website URL must not be blank");
    }

    if (trimmed.length > MAX_LENGTH) {
      throw new InvalidWebsiteUrlError(
        `Website URL must be at most ${MAX_LENGTH} characters long`,
      );
    }

    if (CONTROL_PATTERN.test(trimmed)) {
      throw new InvalidWebsiteUrlError(
        "Website URL must not contain control characters",
      );
    }

    let url: URL;

    try {
      url = new URL(trimmed);
    } catch (error) {
      if (error instanceof TypeError) {
        throw new InvalidWebsiteUrlError(
          "Website URL must be a valid absolute URL",
        );
      }

      throw error;
    }

    if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
      throw new InvalidWebsiteUrlError(
        "Website URL must use the http or https scheme",
      );
    }

    if (url.username.length > 0 || url.password.length > 0) {
      throw new InvalidWebsiteUrlError(
        "Website URL must not contain credentials",
      );
    }

    const normalized = url.toString();

    if (normalized.length > MAX_LENGTH) {
      throw new InvalidWebsiteUrlError(
        `Website URL must be at most ${MAX_LENGTH} characters long`,
      );
    }

    return new WebsiteUrl(normalized);
  }

  /**
   * Compares this website URL with another by value.
   *
   * @param other - The website URL value object to compare with.
   * @returns `true` if both instances hold the same normalized URL, otherwise
   * `false`.
   */
  equals(other: WebsiteUrl): boolean {
    return this.value === other.value;
  }

  /**
   * The length of the normalized URL in characters.
   *
   * @returns The number of characters in the normalized URL.
   */
  get length(): number {
    return this.value.length;
  }

  /**
   * Returns the normalized website URL.
   *
   * @returns The normalized absolute URL, e.g. `"https://example.com/"`.
   */
  reveal(): string {
    return this.value;
  }

  /**
   * Returns the normalized website URL.
   *
   * @returns The normalized absolute URL, e.g. `"https://example.com/"`.
   */
  toString(): string {
    return this.value;
  }

  /**
   * Returns the normalized website URL for `JSON.stringify`.
   *
   * @returns The normalized absolute URL, e.g. `"https://example.com/"`.
   */
  toJSON(): string {
    return this.value;
  }
}
