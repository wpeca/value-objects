const MAX_LENGTH = 100;

export class InvalidFirstNameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidFirstNameError";
  }
}

/**
 * FirstName value object.
 *
 * Guarantees that an instance always holds a validated, trimmed first name.
 */
export class FirstName {
  private constructor(private readonly raw: string) {}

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

  equals(other: FirstName): boolean {
    return this.raw === other.raw;
  }

  get length(): number {
    return this.raw.length;
  }

  reveal(): string {
    return this.raw;
  }

  toString(): string {
    return this.raw;
  }

  toJSON(): string {
    return this.raw;
  }
}
