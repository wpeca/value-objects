const MAX_LENGTH = 100;

export class InvalidLastNameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidLastNameError";
  }
}

/**
 * LastName value object.
 *
 * Guarantees that an instance always holds a validated, trimmed last name.
 */
export class LastName {
  private constructor(private readonly raw: string) {}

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

  equals(other: LastName): boolean {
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
