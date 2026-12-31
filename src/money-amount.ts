import { Currency } from "./currency.js";

// ISO 4217 minor-unit exceptions (list-one published 2026-09-17). All other
// currencies use 2 decimal places.
const ZERO_MINOR_UNITS: ReadonlySet<string> = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "ISK",
  "JPY",
  "KMF",
  "KRW",
  "PYG",
  "RWF",
  "UGX",
  "UYI",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

const THREE_MINOR_UNITS: ReadonlySet<string> = new Set([
  "BHD",
  "IQD",
  "JOD",
  "KWD",
  "LYD",
  "OMR",
  "TND",
]);

const FOUR_MINOR_UNITS: ReadonlySet<string> = new Set(["CLF", "UYW"]);

const NO_MINOR_UNITS: ReadonlySet<string> = new Set([
  "XAG",
  "XAU",
  "XBA",
  "XBB",
  "XBC",
  "XBD",
  "XDR",
  "XPD",
  "XPT",
  "XSU",
  "XTS",
  "XUA",
  "XXX",
]);

const AMOUNT_PATTERN =
  /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/;

const MAX_RAW_LENGTH = 64;
const MAX_EXPONENT = 100;
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Thrown when a money amount does not satisfy the money amount policy.
 *
 * @see {@link MoneyAmount.create}
 */
export class InvalidMoneyAmountError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidMoneyAmountError";
  }
}

/**
 * Returns the number of decimal minor units used by a currency.
 *
 * @param currency - The currency to inspect.
 * @returns The number of decimal places (0, 2, 3, or 4).
 * @throws {@link InvalidMoneyAmountError} If the currency has no decimal
 * minor units.
 */
function minorUnitCount(currency: Currency): number {
  const code = currency.reveal();

  if (NO_MINOR_UNITS.has(code)) {
    throw new InvalidMoneyAmountError(
      `Currency ${code} does not support decimal money amounts`,
    );
  }

  if (ZERO_MINOR_UNITS.has(code)) {
    return 0;
  }

  if (THREE_MINOR_UNITS.has(code)) {
    return 3;
  }

  if (FOUR_MINOR_UNITS.has(code)) {
    return 4;
  }

  return 2;
}

/**
 * Parses a decimal amount into exact integer minor units.
 *
 * @param value - A finite number or decimal string.
 * @param decimals - The number of decimal places supported by the currency.
 * @returns The amount in minor units.
 * @throws {@link InvalidMoneyAmountError} If the value is blank, not a valid
 * decimal, has too many decimal places, or is outside the safe integer range.
 */
function parseAmount(value: number | string, decimals: number): number {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new InvalidMoneyAmountError("Money amount must be a finite number");
  }

  const raw = typeof value === "number" ? String(value) : value.trim();

  if (raw.length === 0) {
    throw new InvalidMoneyAmountError("Money amount must not be blank");
  }

  if (raw.length > MAX_RAW_LENGTH) {
    throw new InvalidMoneyAmountError("Money amount is too large");
  }

  const match = AMOUNT_PATTERN.exec(raw);

  if (match === null) {
    throw new InvalidMoneyAmountError(
      "Money amount must be a valid decimal number",
    );
  }

  const sign = match[1] === "-" ? -1n : 1n;
  const integerPart = match[2] ?? "";
  const fractionPart = match[3] ?? match[4] ?? "";
  const exponent = match[5] === undefined ? 0 : Number(match[5]);

  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > MAX_EXPONENT) {
    throw new InvalidMoneyAmountError("Money amount is too large");
  }

  const digits = `${integerPart}${fractionPart}`.replace(/^0+(?=\d)/, "");
  const shift = exponent - fractionPart.length + decimals;
  let magnitude: bigint;

  if (shift >= 0) {
    magnitude = BigInt(digits) * 10n ** BigInt(shift);
  } else {
    const cut = -shift;
    const numerator = BigInt(digits);

    if (digits.length <= cut) {
      if (numerator !== 0n) {
        throw new InvalidMoneyAmountError(
          "Money amount has too many decimal places for its currency",
        );
      }

      magnitude = 0n;
    } else {
      const divisor = 10n ** BigInt(cut);

      if (numerator % divisor !== 0n) {
        throw new InvalidMoneyAmountError(
          "Money amount has too many decimal places for its currency",
        );
      }

      magnitude = numerator / divisor;
    }
  }

  const minorUnits = sign * magnitude;

  if (magnitude > MAX_SAFE_BIGINT) {
    throw new InvalidMoneyAmountError(
      "Money amount is outside the supported range",
    );
  }

  return Number(minorUnits);
}

/**
 * MoneyAmount value object.
 *
 * @remarks
 * Guarantees that an instance always holds an exact, signed monetary amount in
 * a supported {@link Currency}. Amounts are stored as integer minor units
 * (e.g. cents for `USD`) to avoid floating-point rounding errors. The amount
 * may be a number or a decimal string; values with more fractional digits than
 * the currency allows are rejected unless the extra digits are zeros.
 * Currencies without decimal minor units (such as `XAU` and `XXX`) are not
 * supported.
 *
 * @example
 * ```ts
 * const price = MoneyAmount.create("19.99", "USD");
 * price.amount; // 19.99
 * price.minorUnits; // 1999
 * price.currency.reveal(); // "USD"
 * price.toString(); // "19.99 USD"
 * ```
 */
export class MoneyAmount {
  private constructor(
    private readonly minorUnitsValue: number,
    private readonly currencyValue: Currency,
    private readonly decimals: number,
  ) {}

  /**
   * Validates an amount and currency and creates a money amount.
   *
   * @param amount - The monetary amount as a number or decimal string. A
   * leading sign is allowed.
   * @param currency - The currency value object or ISO 4217 code.
   * @returns The validated money amount value object.
   * @throws {@link InvalidMoneyAmountError} If the amount is blank, not a
   * valid decimal, has too many decimal places for the currency, is outside
   * the supported range, or uses a currency without decimal minor units.
   * @throws {@link InvalidCurrencyError} If `currency` is a string that is
   * not a supported ISO 4217 code.
   *
   * @example
   * ```ts
   * const price = MoneyAmount.create("19.99", "USD");
   * const fee = MoneyAmount.create(2.5, Currency.create("USD"));
   * ```
   */
  static create(
    amount: number | string,
    currency: Currency | string,
  ): MoneyAmount {
    const currencyValue =
      currency instanceof Currency ? currency : Currency.create(currency);
    const decimals = minorUnitCount(currencyValue);
    const minorUnits = parseAmount(amount, decimals);

    return new MoneyAmount(minorUnits, currencyValue, decimals);
  }

  /**
   * Creates a money amount from already validated integer minor units.
   *
   * @param minorUnits - The signed amount in minor units.
   * @param currency - The currency of the amount.
   * @param decimals - The currency's number of decimal places.
   * @returns The money amount value object.
   * @throws {@link InvalidMoneyAmountError} If `minorUnits` is not a safe
   * integer.
   */
  private static fromMinorUnits(
    minorUnits: number,
    currency: Currency,
    decimals: number,
  ): MoneyAmount {
    if (!Number.isSafeInteger(minorUnits)) {
      throw new InvalidMoneyAmountError(
        "Money amount is outside the supported range",
      );
    }

    return new MoneyAmount(
      minorUnits === 0 ? 0 : minorUnits,
      currency,
      decimals,
    );
  }

  /**
   * The amount in major units as a number.
   *
   * @remarks
   * For exact storage or arithmetic, prefer {@link MoneyAmount.minorUnits};
   * very large amounts may lose precision when converted to a JavaScript
   * number.
   *
   * @returns The amount in major units, e.g. `19.99` for `"19.99 USD"`.
   */
  get amount(): number {
    return this.minorUnitsValue / 10 ** this.decimals;
  }

  /**
   * The exact amount in integer minor units.
   *
   * @returns The signed amount in minor units, e.g. `1999` for `"19.99 USD"`.
   */
  get minorUnits(): number {
    return this.minorUnitsValue;
  }

  /**
   * The currency of this amount.
   *
   * @returns The validated currency value object.
   */
  get currency(): Currency {
    return this.currencyValue;
  }

  /**
   * Compares this money amount with another by currency and minor units.
   *
   * @param other - The money amount value object to compare with.
   * @returns `true` if both instances have the same currency and amount,
   * otherwise `false`. Amounts in different currencies are never equal.
   */
  equals(other: MoneyAmount): boolean {
    return (
      this.currencyValue.equals(other.currencyValue) &&
      this.minorUnitsValue === other.minorUnitsValue
    );
  }

  /**
   * Adds another money amount in the same currency.
   *
   * @param other - The money amount to add.
   * @returns A new money amount representing the sum.
   * @throws {@link InvalidMoneyAmountError} If the currencies differ or the
   * result is outside the supported range.
   */
  add(other: MoneyAmount): MoneyAmount {
    this.assertSameCurrency(other, "add");

    return MoneyAmount.fromMinorUnits(
      this.minorUnitsValue + other.minorUnitsValue,
      this.currencyValue,
      this.decimals,
    );
  }

  /**
   * Subtracts another money amount in the same currency.
   *
   * @param other - The money amount to subtract.
   * @returns A new money amount representing the difference.
   * @throws {@link InvalidMoneyAmountError} If the currencies differ or the
   * result is outside the supported range.
   */
  subtract(other: MoneyAmount): MoneyAmount {
    this.assertSameCurrency(other, "subtract");

    return MoneyAmount.fromMinorUnits(
      this.minorUnitsValue - other.minorUnitsValue,
      this.currencyValue,
      this.decimals,
    );
  }

  /**
   * Multiplies this money amount by a finite factor.
   *
   * @remarks
   * The result is rounded to the nearest minor unit, with halves rounded away
   * from zero.
   *
   * @param factor - The finite multiplier.
   * @returns A new money amount in the same currency.
   * @throws {@link InvalidMoneyAmountError} If `factor` is not finite or the
   * result is outside the supported range.
   */
  multiply(factor: number): MoneyAmount {
    if (!Number.isFinite(factor)) {
      throw new InvalidMoneyAmountError(
        "Money amount multiplier must be a finite number",
      );
    }

    const product = this.minorUnitsValue * factor;
    const rounded = product < 0 ? -Math.round(-product) : Math.round(product);

    return MoneyAmount.fromMinorUnits(
      rounded,
      this.currencyValue,
      this.decimals,
    );
  }

  /**
   * Ensures two money amounts use the same currency.
   *
   * @param other - The other money amount.
   * @param operation - The operation name used in the error message.
   * @throws {@link InvalidMoneyAmountError} If the currencies differ.
   */
  private assertSameCurrency(other: MoneyAmount, operation: string): void {
    if (!this.currencyValue.equals(other.currencyValue)) {
      throw new InvalidMoneyAmountError(
        `Cannot ${operation} money amounts in ${this.currencyValue.reveal()} and ${other.currencyValue.reveal()}`,
      );
    }
  }

  /**
   * Returns the amount as a canonical decimal string without the currency.
   *
   * @returns The amount formatted with the currency's decimal places.
   */
  private formatAmount(): string {
    const factor = 10 ** this.decimals;
    const absolute = Math.abs(this.minorUnitsValue);
    const whole = Math.floor(absolute / factor);
    const sign = this.minorUnitsValue < 0 ? "-" : "";

    if (this.decimals === 0) {
      return `${sign}${whole}`;
    }

    const fraction = String(absolute % factor).padStart(this.decimals, "0");

    return `${sign}${whole}.${fraction}`;
  }

  /**
   * Returns the amount in major units.
   *
   * @returns The amount in major units, e.g. `19.99`.
   */
  reveal(): number {
    return this.amount;
  }

  /**
   * Returns the formatted amount and currency code.
   *
   * @returns The amount and ISO 4217 code, e.g. `"19.99 USD"`.
   */
  toString(): string {
    return `${this.formatAmount()} ${this.currencyValue.reveal()}`;
  }

  /**
   * Returns the amount and currency for `JSON.stringify`.
   *
   * @returns An object with the major-unit `amount` and ISO 4217 `currency`
   * code, e.g. `{ amount: 19.99, currency: "USD" }`.
   */
  toJSON(): { amount: number; currency: string } {
    return {
      amount: this.amount,
      currency: this.currencyValue.reveal(),
    };
  }
}
