const CLOCK_SKEW_MS = 5 * 60 * 1000;

/**
 * Thrown when a created-at timestamp does not satisfy the created-at policy.
 *
 * @see {@link CreatedAt.create}
 */
export class InvalidCreatedAtError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidCreatedAtError";
  }
}

/**
 * CreatedAt value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid timestamp that is not in
 * the future (allowing a 5-minute clock-skew tolerance). The value is stored
 * as an immutable `Date`; {@link CreatedAt.reveal} returns a defensive copy.
 *
 * @example
 * ```ts
 * const createdAt = CreatedAt.now();
 * createdAt.toString(); // ISO-8601 timestamp
 * ```
 */
export class CreatedAt {
  private constructor(private readonly date: Date) {}

  /**
   * Validates a timestamp and wraps it in a created-at value object.
   *
   * @param value - A `Date`, ISO-8601 string, or epoch milliseconds.
   * @returns The validated created-at value object.
   * @throws {@link InvalidCreatedAtError} If the timestamp is invalid or in
   * the future beyond the clock-skew tolerance.
   *
   * @example
   * ```ts
   * const createdAt = CreatedAt.create("2026-01-01T00:00:00.000Z");
   * ```
   */
  static create(value: Date | string | number): CreatedAt {
    const date =
      value instanceof Date ? new Date(value.getTime()) : new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new InvalidCreatedAtError("Created at must be a valid date");
    }

    if (date.getTime() > Date.now() + CLOCK_SKEW_MS) {
      throw new InvalidCreatedAtError("Created at must not be in the future");
    }

    return new CreatedAt(date);
  }

  /**
   * Creates a created-at value object for the current time.
   *
   * @returns The created-at value object for now.
   */
  static now(): CreatedAt {
    return new CreatedAt(new Date());
  }

  /**
   * Compares this timestamp with another by instant.
   *
   * @param other - The created-at value object to compare with.
   * @returns `true` if both instances represent the same instant, otherwise `false`.
   */
  equals(other: CreatedAt): boolean {
    return this.date.getTime() === other.date.getTime();
  }

  /**
   * Returns a copy of the underlying timestamp.
   *
   * @returns A new `Date` for this instant.
   */
  reveal(): Date {
    return new Date(this.date.getTime());
  }

  /**
   * Returns the timestamp as an ISO-8601 string.
   *
   * @returns The ISO-8601 representation of the timestamp.
   */
  toString(): string {
    return this.date.toISOString();
  }

  /**
   * Returns the timestamp as an ISO-8601 string for `JSON.stringify`.
   *
   * @returns The ISO-8601 representation of the timestamp.
   */
  toJSON(): string {
    return this.date.toISOString();
  }
}
