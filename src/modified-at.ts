import type { CreatedAt } from "./created-at.js";

const CLOCK_SKEW_MS = 5 * 60 * 1000;

/**
 * Thrown when a modified-at timestamp does not satisfy the modified-at policy.
 *
 * @see {@link ModifiedAt.create}
 */
export class InvalidModifiedAtError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidModifiedAtError";
  }
}

/**
 * ModifiedAt value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid timestamp that is not in
 * the future (allowing a 5-minute clock-skew tolerance) and, when a
 * {@link CreatedAt} is provided, does not precede it. The value is stored as
 * an immutable `Date`; {@link ModifiedAt.reveal} returns a defensive copy.
 *
 * @example
 * ```ts
 * const createdAt = CreatedAt.now();
 * const modifiedAt = ModifiedAt.now();
 * modifiedAt.toString(); // ISO-8601 timestamp
 * ```
 */
export class ModifiedAt {
  private constructor(private readonly date: Date) {}

  /**
   * Validates a timestamp and wraps it in a modified-at value object.
   *
   * @param value - A `Date`, ISO-8601 string, or epoch milliseconds.
   * @param notBefore - Optional creation timestamp that this timestamp must
   * not precede.
   * @returns The validated modified-at value object.
   * @throws {@link InvalidModifiedAtError} If the timestamp is invalid, in
   * the future beyond the clock-skew tolerance, or earlier than `notBefore`.
   *
   * @example
   * ```ts
   * const modifiedAt = ModifiedAt.create(new Date(), createdAt);
   * ```
   */
  static create(
    value: Date | string | number,
    notBefore?: CreatedAt,
  ): ModifiedAt {
    const date =
      value instanceof Date ? new Date(value.getTime()) : new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new InvalidModifiedAtError("Modified at must be a valid date");
    }

    if (date.getTime() > Date.now() + CLOCK_SKEW_MS) {
      throw new InvalidModifiedAtError("Modified at must not be in the future");
    }

    if (
      notBefore !== undefined &&
      date.getTime() < notBefore.reveal().getTime()
    ) {
      throw new InvalidModifiedAtError(
        "Modified at must not be before created at",
      );
    }

    return new ModifiedAt(date);
  }

  /**
   * Creates a modified-at value object for the current time.
   *
   * @param notBefore - Optional creation timestamp that the current time must
   * not precede.
   * @returns The modified-at value object for now.
   * @throws {@link InvalidModifiedAtError} If `notBefore` is later than now
   * beyond the clock-skew tolerance.
   */
  static now(notBefore?: CreatedAt): ModifiedAt {
    return ModifiedAt.create(new Date(), notBefore);
  }

  /**
   * Compares this timestamp with another by instant.
   *
   * @param other - The modified-at value object to compare with.
   * @returns `true` if both instances represent the same instant, otherwise `false`.
   */
  equals(other: ModifiedAt): boolean {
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
