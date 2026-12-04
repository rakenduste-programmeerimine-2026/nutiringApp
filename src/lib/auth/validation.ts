/** Validation for exam accounts. Used by the server actions and reusable in the UI. */

export const USERNAME_RE = /^[a-zA-Z0-9_-]{3,30}$/;
export const PIN_RE = /^[0-9]{6,20}$/;

export const MESSAGES = {
  usernameInvalid:
    "Kasutajanimi peab olema 3–30 märki pikk ja sisaldama ainult tähti, numbreid, märke _ ja -.",
  pinInvalid: "PIN peab koosnema ainult numbritest ja olema 6–20 numbrit pikk.",
  pinTooSimple: "See PIN on liiga lihtne. Vali PIN, mida on raske ära arvata.",
  pinMismatch: "PIN-koodid ei ühti.",
  usernameTaken: "See kasutajanimi on juba võetud.",
  wrongCredentials: "Vale kasutajanimi või PIN.",
  tooManySignups:
    "Sellest võrgust on loodud liiga palju uusi kontosid. Proovi hiljem uuesti.",
  generic: "Midagi läks valesti. Proovi uuesti.",
} as const;

export function lockedMessage(minutes: number): string {
  return `Konto on lukustatud. Proovi uuesti ${minutes} min pärast.`;
}

/** Returns an Estonian error message, or null when the username is fine. */
export function validateUsername(username: string): string | null {
  return USERNAME_RE.test(username) ? null : MESSAGES.usernameInvalid;
}

/** Returns an Estonian error message, or null when the PIN is fine. */
export function validatePin(pin: string): string | null {
  return PIN_RE.test(pin) ? null : MESSAGES.pinInvalid;
}

/** Well-known PINs that the rules below do not catch. */
const COMMON_PINS = new Set(["112233", "159753", "147258", "147258369", "789456", "789456123", "102030"]);

/**
 * True when a PIN is easy to guess: one digit repeated (111111), a straight run
 * up or down (123456, 654321), a short block repeated (123123, 696969) or a
 * well-known PIN. Checked only for NEW accounts – login keeps accepting old PINs.
 */
export function isSimplePin(pin: string): boolean {
  // (\d+)\1+ = one block of digits, then the same block again one or more times.
  // This also covers one repeated digit (block "1" → 111111).
  if (/^(\d+)\1+$/.test(pin)) return true;

  // every next digit is exactly 1 bigger (123456) or 1 smaller (654321)
  const steps = [...pin].slice(1).map((d, i) => Number(d) - Number(pin[i]));
  if (steps.every((s) => s === 1) || steps.every((s) => s === -1)) return true;

  return COMMON_PINS.has(pin);
}

/** First error found for a registration form, or null. */
export function validateRegistration(
  username: string,
  pin: string,
  pinRepeat: string,
): string | null {
  return (
    validateUsername(username) ??
    validatePin(pin) ??
    (isSimplePin(pin) ? MESSAGES.pinTooSimple : null) ??
    (pin === pinRepeat ? null : MESSAGES.pinMismatch)
  );
}

/** The hidden e-mail Supabase Auth uses for a username (the user never sees it). */
export function usernameToEmail(username: string): string {
  return `${username.toLowerCase()}@nutiring.local`;
}
