const E164_PATTERN = /^\+[1-9]\d{6,14}$/;
const SEPARATORS_PATTERN = /[\s().-]/g;

/**
 * Thrown when a phone number does not satisfy the phone number policy.
 *
 * @see {@link PhoneNumber.create}
 */
export class InvalidPhoneNumberError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidPhoneNumberError";
  }
}

/**
 * PhoneNumber value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid phone number normalized
 * to E.164 format (e.g. `+14155552671`). Input may contain common formatting
 * separators (spaces, hyphens, parentheses, dots), which are stripped before
 * validation. The number must start with `+`, a non-zero country code, and
 * contain 7 to 15 digits in total.
 *
 * @example
 * ```ts
 * const phone = PhoneNumber.create("+1 (415) 555-2671");
 * phone.reveal(); // "+14155552671"
 * ```
 */
export class PhoneNumber {
  private constructor(private readonly raw: string) {}

  /**
   * Validates and normalizes a phone number to E.164 format.
   *
   * @param value - The phone number to validate.
   * @returns The validated phone number value object.
   * @throws {@link InvalidPhoneNumberError} If the phone number violates the
   * policy.
   *
   * @example
   * ```ts
   * const phone = PhoneNumber.create("+14155552671");
   * ```
   */
  static create(value: string): PhoneNumber {
    const normalized = value.trim().replace(SEPARATORS_PATTERN, "");

    if (normalized.length === 0) {
      throw new InvalidPhoneNumberError("Phone number must not be blank");
    }

    if (!E164_PATTERN.test(normalized)) {
      throw new InvalidPhoneNumberError(
        "Phone number must be in E.164 format (e.g. +14155552671)",
      );
    }

    return new PhoneNumber(normalized);
  }

  /**
   * Compares this phone number with another by value.
   *
   * @param other - The phone number value object to compare with.
   * @returns `true` if both instances hold the same number, otherwise `false`.
   */
  equals(other: PhoneNumber): boolean {
    return this.raw === other.raw;
  }

  /**
   * The length of the normalized phone number in characters.
   *
   * @returns The number of characters in the E.164 phone number.
   */
  get length(): number {
    return this.raw.length;
  }

  /**
   * Returns the normalized phone number.
   *
   * @returns The E.164 phone number, e.g. `"+14155552671"`.
   */
  reveal(): string {
    return this.raw;
  }

  /**
   * Returns the normalized phone number.
   *
   * @returns The E.164 phone number, e.g. `"+14155552671"`.
   */
  toString(): string {
    return this.raw;
  }

  /**
   * Returns the normalized phone number for `JSON.stringify`.
   *
   * @returns The E.164 phone number, e.g. `"+14155552671"`.
   */
  toJSON(): string {
    return this.raw;
  }
}
