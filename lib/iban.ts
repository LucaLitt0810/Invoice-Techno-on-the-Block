// IBAN validation helpers.
// Supports standard IBAN checksum validation (ISO 13616) and Swiss QR-IBAN checks.

export function normalizeIban(iban: string): string {
  return iban.replace(/\s+/g, '').toUpperCase();
}

export interface IbanValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate an IBAN using the standard MOD97-10 algorithm.
 * Returns a result with a human-readable error message when invalid.
 */
export function validateIban(iban: string): IbanValidationResult {
  const cleaned = normalizeIban(iban);

  if (!cleaned) {
    return { valid: false, error: 'IBAN ist leer.' };
  }

  // Format: two letters (country), two digits (check), then alphanumeric
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(cleaned)) {
    if (!/^[A-Z]/.test(cleaned)) {
      return { valid: false, error: 'IBAN muss mit einem zweistelligen Ländercode beginnen (z. B. CH, DE).' };
    }
    return { valid: false, error: 'IBAN enthält ungültige Zeichen. Sie besteht aus Buchstaben und Ziffern.' };
  }

  // Length check (IBANs are between 15 and 34 characters)
  if (cleaned.length < 15 || cleaned.length > 34) {
    return { valid: false, error: `IBAN hat ${cleaned.length} Zeichen, erwartet werden 15–34 Zeichen.` };
  }

  // Move the first 4 characters to the end
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);

  // Convert letters to numbers (A=10, B=11, ..., Z=35)
  let numeric = '';
  for (const ch of rearranged) {
    if (/[A-Z]/.test(ch)) {
      numeric += (ch.charCodeAt(0) - 55).toString();
    } else {
      numeric += ch;
    }
  }

  // MOD97-10 check
  try {
    if (BigInt(numeric) % BigInt(97) !== BigInt(1)) {
      return { valid: false, error: 'Prüfziffer der IBAN ist falsch. Mindestens eine Ziffer wurde vertauscht.' };
    }
  } catch {
    return { valid: false, error: 'IBAN konnte nicht geprüft werden.' };
  }

  return { valid: true };
}

/**
 * Simple boolean wrapper around validateIban.
 */
export function isValidIban(iban: string): boolean {
  return validateIban(iban).valid;
}

export function validateQrBillIban(iban: string): IbanValidationResult {
  const cleaned = normalizeIban(iban);
  const standard = validateIban(cleaned);
  if (!standard.valid) {
    return { valid: false, error: `IBAN ungültig: ${standard.error}` };
  }

  if (!/^(CH|LI)/.test(cleaned) || cleaned.length !== 21) {
    return { valid: false, error: 'IBAN für den QR-Zahlteil muss eine Schweizer oder Liechtensteiner IBAN sein.' };
  }

  return { valid: true };
}

export function isValidQrBillIban(iban: string): boolean {
  return validateQrBillIban(iban).valid;
}

/**
 * Validate a Swiss QR-IBAN.
 * A QR-IBAN must be a valid Swiss/Liechtenstein IBAN with the
 * creditor identifier (positions 5-9) between 30000 and 31999.
 */
export function validateQrIban(iban: string): IbanValidationResult {
  const cleaned = normalizeIban(iban);

  if (!cleaned) {
    return { valid: false, error: 'QR-IBAN ist leer.' };
  }

  const standard = validateIban(cleaned);
  if (!standard.valid) {
    return { valid: false, error: `QR-IBAN ungültig: ${standard.error}` };
  }

  if (!/^CH\d{2}3\d{4}/.test(cleaned) && !/^LI\d{2}3\d{4}/.test(cleaned)) {
    return { valid: false, error: 'QR-IBAN muss eine Schweizer oder Liechtensteiner IBAN sein und an Position 5 mit „3“ beginnen (z. B. CHxx 3xxxx ...).' };
  }

  const iid = Number(cleaned.slice(4, 9));
  if (iid < 30000 || iid > 31999) {
    return { valid: false, error: `QR-IBAN-Kennung ${iid} liegt ausserhalb des gültigen Bereichs 30000–31999.` };
  }

  return { valid: true };
}

/**
 * Simple boolean wrapper around validateQrIban.
 */
export function isValidQrIban(iban: string): boolean {
  return validateQrIban(iban).valid;
}
