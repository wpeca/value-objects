const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Thrown when a date of birth does not satisfy the date of birth policy.
 *
 * @see {@link DateOfBirth.create}
 */
export class InvalidDateOfBirthError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidDateOfBirthError";
  }
}

/**
 * Creates a `Date` at UTC midnight for the given calendar components.
 *
 * @param year - The full four-digit year.
 * @param monthIndex - The zero-based month index.
 * @param day - The day of the month.
 * @returns The corresponding UTC date.
 */
function utcDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(Date.UTC(2000, monthIndex, day));
  date.setUTCFullYear(year);
  return date;
}

/**
 * Parses a `Date` or `YYYY-MM-DD` string into a UTC-midnight date.
 *
 * @param value - The date to parse.
 * @returns The normalized UTC date.
 * @throws {@link InvalidDateOfBirthError} If the value is not a valid
 * calendar date.
 */
function parseDate(value: Date | string): Date {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new InvalidDateOfBirthError("Date of birth must be a valid date");
    }

    return utcDate(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate(),
    );
  }

  const match = DATE_ONLY_PATTERN.exec(value.trim());

  if (match === null) {
    throw new InvalidDateOfBirthError(
      "Date of birth must be a valid date in YYYY-MM-DD format",
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = utcDate(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new InvalidDateOfBirthError(
      "Date of birth must be a valid calendar date",
    );
  }

  return date;
}

/**
 * DateOfBirth value object.
 *
 * @remarks
 * Guarantees that an instance always holds a valid calendar date that is not
 * in the future. The date is stored at UTC midnight and serialized as
 * `YYYY-MM-DD`. A `Date` is interpreted using its UTC calendar date; strings
 * must be strict `YYYY-MM-DD` dates, and timestamps with a time component are
 * rejected. Future dates are compared against the current UTC date.
 * {@link DateOfBirth.reveal} returns a defensive copy of the `Date`.
 *
 * @example
 * ```ts
 * const dateOfBirth = DateOfBirth.create("1990-01-31");
 * dateOfBirth.toString(); // "1990-01-31"
 * ```
 */
export class DateOfBirth {
  private constructor(private readonly date: Date) {}

  /**
   * Validates a date of birth.
   *
   * @param value - A `Date`, or a strict `YYYY-MM-DD` date string.
   * @returns The validated date of birth value object.
   * @throws {@link InvalidDateOfBirthError} If the date is invalid, not in
   * `YYYY-MM-DD` format, or later than the current UTC date.
   *
   * @example
   * ```ts
   * const dateOfBirth = DateOfBirth.create("1990-01-31");
   * ```
   */
  static create(value: Date | string): DateOfBirth {
    const date = parseDate(value);
    const now = new Date();
    const today = utcDate(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );

    if (date.getTime() > today.getTime()) {
      throw new InvalidDateOfBirthError(
        "Date of birth must not be in the future",
      );
    }

    return new DateOfBirth(date);
  }

  /**
   * Compares this date of birth with another by calendar date.
   *
   * @param other - The date of birth value object to compare with.
   * @returns `true` if both instances represent the same date, otherwise
   * `false`.
   */
  equals(other: DateOfBirth): boolean {
    return this.date.getTime() === other.date.getTime();
  }

  /**
   * Returns a copy of the underlying date at UTC midnight.
   *
   * @returns A new `Date` for this calendar date.
   */
  reveal(): Date {
    return new Date(this.date.getTime());
  }

  /**
   * Returns the date of birth as a `YYYY-MM-DD` string.
   *
   * @returns The date in `YYYY-MM-DD` format.
   */
  toString(): string {
    return this.date.toISOString().slice(0, 10);
  }

  /**
   * Returns the date of birth as a `YYYY-MM-DD` string for `JSON.stringify`.
   *
   * @returns The date in `YYYY-MM-DD` format.
   */
  toJSON(): string {
    return this.date.toISOString().slice(0, 10);
  }
}
