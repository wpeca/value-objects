// Officially assigned ISO 3166-1 alpha-2 country codes (249 codes).
const ISO_3166_ALPHA2_CODES: ReadonlySet<string> = new Set(
  (
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH " +
    "BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL " +
    "CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET " +
    "FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU " +
    "GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE " +
    "KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC " +
    "MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC " +
    "NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT " +
    "PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR " +
    "SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA " +
    "UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
  ).split(" "),
);

const CODE_PATTERN = /^[A-Za-z]{2}$/;

/**
 * Thrown when a country code does not satisfy the country code policy.
 *
 * @see {@link CountryCode.create}
 */
export class InvalidCountryCodeError extends Error {
  /**
   * @param message - Description of the policy violation.
   */
  constructor(message: string) {
    super(message);
    this.name = "InvalidCountryCodeError";
  }
}

/**
 * CountryCode value object.
 *
 * @remarks
 * Guarantees that an instance always holds an officially assigned ISO 3166-1
 * alpha-2 country code in uppercase (e.g. `US`). Input is trimmed and
 * normalized to uppercase. Blank, malformed, and unassigned codes are
 * rejected.
 *
 * @example
 * ```ts
 * const country = CountryCode.create(" us ");
 * country.reveal(); // "US"
 * ```
 */
export class CountryCode {
  private constructor(private readonly code: string) {}

  /**
   * Validates and normalizes an ISO 3166-1 alpha-2 country code.
   *
   * @param value - A two-letter ISO 3166-1 alpha-2 country code, in any letter
   * case.
   * @returns The validated country code value object in uppercase.
   * @throws {@link InvalidCountryCodeError} If the code is blank, malformed,
   * or not an officially assigned ISO 3166-1 alpha-2 code.
   *
   * @example
   * ```ts
   * const country = CountryCode.create("us");
   * country.reveal(); // "US"
   * ```
   */
  static create(value: string): CountryCode {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      throw new InvalidCountryCodeError("Country code must not be blank");
    }

    if (!CODE_PATTERN.test(trimmed)) {
      throw new InvalidCountryCodeError(
        "Country code must be a 2-letter ISO 3166-1 alpha-2 code",
      );
    }

    const normalized = trimmed.toUpperCase();

    if (!ISO_3166_ALPHA2_CODES.has(normalized)) {
      throw new InvalidCountryCodeError(
        `Unsupported ISO 3166-1 alpha-2 country code: ${normalized}`,
      );
    }

    return new CountryCode(normalized);
  }

  /**
   * Compares this country code with another by value.
   *
   * @param other - The country code value object to compare with.
   * @returns `true` if both instances hold the same code, otherwise `false`.
   */
  equals(other: CountryCode): boolean {
    return this.code === other.code;
  }

  /**
   * The length of the ISO 3166-1 alpha-2 country code in characters, always 2.
   *
   * @returns Always `2`.
   */
  get length(): number {
    return this.code.length;
  }

  /**
   * Returns the ISO 3166-1 alpha-2 country code.
   *
   * @returns The uppercase country code, e.g. `"US"`.
   */
  reveal(): string {
    return this.code;
  }

  /**
   * Returns the ISO 3166-1 alpha-2 country code.
   *
   * @returns The uppercase country code, e.g. `"US"`.
   */
  toString(): string {
    return this.code;
  }

  /**
   * Returns the ISO 3166-1 alpha-2 country code for `JSON.stringify`.
   *
   * @returns The uppercase country code, e.g. `"US"`.
   */
  toJSON(): string {
    return this.code;
  }
}
