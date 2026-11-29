const NEPALI_DIGITS = ['\u0966', '\u0967', '\u0968', '\u0969', '\u096A', '\u096B', '\u096C', '\u096D', '\u096E', '\u096F'];

export function toNepaliDigits(value) {
  return String(value).replace(/[0-9]/g, d => NEPALI_DIGITS[parseInt(d)]);
}
