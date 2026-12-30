// Active ISO 4217 list-one codes (published 2026-09-17), including fund,
// precious-metal, testing (XTS), and no-currency (XXX) codes.
const ISO_4217_CODES: ReadonlySet<string> = new Set(
  (
    "AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BOV " +
    "BRL BSD BTN BWP BYN BZD CAD CDF CHE CHF CHW CLF CLP CNY COP COU CRC CUP " +
    "CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF " +
    "GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR " +
    "KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT " +
    "MOP MRU MUR MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN " +
    "PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE " +
    "SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX " +
    "USD USN UYI UYU UYW UZS VED VES VND VUV WST XAD XAF XAG XAU XBA XBB XBC " +
    "XBD XCD XCG XDR XOF XPD XPF XPT XSU XTS XUA XXX YER ZAR ZMW ZWG"
  ).split(" "),
);

const CODE_PATTERN = /^[A-Za-z]{3}$/;

/**
 * Thrown when a currency code does not satisfy the currency policy.
 *
 * @see {@link Currency.create}
 */
export class InvalidCurrencyError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidCurrencyError";
  }
}

/**
 * Currency value object.
 *
 * @remarks
 * Guarantees that an instance always holds an active ISO 4217 currency code
 * in uppercase (e.g. `USD`). Input is trimmed and normalized to uppercase.
 * Blank, malformed, and unsupported codes are rejected. Fund, precious-metal,
 * testing (`XTS`), and no-currency (`XXX`) codes from ISO 4217 are accepted.
 *
 * @example
 * ```ts
 * const currency = Currency.create(" usd ");
 * currency.reveal(); // "USD"
 * ```
 */
export class Currency {
  private constructor(private readonly code: string) {}

  /**
   * Validates and normalizes an ISO 4217 currency code.
   *
   * @param value - A three-letter ISO 4217 currency code, in any letter case.
   * @returns The validated currency value object with an uppercase code.
   * @throws {@link InvalidCurrencyError} If the code is blank, malformed, or
   * not a supported ISO 4217 code.
   *
   * @example
   * ```ts
   * const currency = Currency.create("eur");
   * currency.reveal(); // "EUR"
   * ```
   */
  static create(value: string): Currency {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidCurrencyError("Currency code must not be blank");
    }

    if (!CODE_PATTERN.test(trimmed)) {
      throw new InvalidCurrencyError(
        "Currency code must be a 3-letter ISO 4217 code",
      );
    }

    const normalized = trimmed.toUpperCase();

    if (!ISO_4217_CODES.has(normalized)) {
      throw new InvalidCurrencyError(
        `Unsupported ISO 4217 currency code: ${normalized}`,
      );
    }

    return new Currency(normalized);
  }

  /**
   * Compares this currency with another by value.
   *
   * @param other - The currency value object to compare with.
   * @returns `true` if both instances hold the same code, otherwise `false`.
   */
  equals(other: Currency): boolean {
    return this.code === other.code;
  }

  /**
   * The length of the ISO 4217 currency code in characters, always 3.
   *
   * @returns Always `3`.
   */
  get length(): number {
    return this.code.length;
  }

  /**
   * Returns the ISO 4217 currency code.
   *
   * @returns The uppercase currency code, e.g. `"USD"`.
   */
  reveal(): string {
    return this.code;
  }

  /**
   * Returns the ISO 4217 currency code.
   *
   * @returns The uppercase currency code, e.g. `"USD"`.
   */
  toString(): string {
    return this.code;
  }

  /**
   * Returns the ISO 4217 currency code for `JSON.stringify`.
   *
   * @returns The uppercase currency code, e.g. `"USD"`.
   */
  toJSON(): string {
    return this.code;
  }
}
