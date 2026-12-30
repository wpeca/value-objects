/**
 * Thrown when an identifier does not satisfy the identifier policy.
 *
 * @see {@link Identifier.create}
 */
export class InvalidIdentifierError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidIdentifierError";
  }
}

/**
 * Identifier value object.
 *
 * @remarks
 * Guarantees that an instance always holds a non-negative safe integer.
 * Accepts a number or a decimal-digit string (e.g. from a database row) and
 * normalizes it to a number.
 *
 * @example
 * ```ts
 * const id = Identifier.create(42);
 * id.reveal(); // 42
 * ```
 */
export class Identifier {
  private constructor(private readonly value: number) {}

  /**
   * Validates and normalizes a numeric identifier.
   *
   * @param value - A non-negative safe integer, or a decimal-digit string.
   * @returns The validated identifier value object.
   * @throws {@link InvalidIdentifierError} If the value is negative, not an
   * integer, not a safe integer, or not numeric.
   *
   * @example
   * ```ts
   * const id = Identifier.create("42");
   * ```
   */
  static create(value: number | string): Identifier {
    const parsed =
      typeof value === "string"
        ? /^\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN
        : value;

    if (!Number.isSafeInteger(parsed)) {
      throw new InvalidIdentifierError(
        "Identifier must be a non-negative safe integer",
      );
    }

    if (parsed < 0) {
      throw new InvalidIdentifierError("Identifier must not be negative");
    }

    return new Identifier(parsed);
  }

  /**
   * Compares this identifier with another by value.
   *
   * @param other - The identifier value object to compare with.
   * @returns `true` if both instances hold the same number, otherwise `false`.
   */
  equals(other: Identifier): boolean {
    return this.value === other.value;
  }

  /**
   * Returns the numeric identifier.
   *
   * @returns The non-negative integer value.
   */
  reveal(): number {
    return this.value;
  }

  /**
   * Returns the identifier as a decimal string.
   *
   * @returns The identifier as a string, e.g. `"42"`.
   */
  toString(): string {
    return String(this.value);
  }

  /**
   * Returns the identifier as a number for `JSON.stringify`.
   *
   * @returns The non-negative integer value.
   */
  toJSON(): number {
    return this.value;
  }
}
