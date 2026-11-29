import i18n from "../i18n/config";
import { toNepaliDigits } from "./toNepaliDigits";

export function formatNumber(value, options = {}) {
  const num = Number(value || 0);
  const { minimumFractionDigits = 0, maximumFractionDigits = 2 } = options;

  const formatted = new Intl.NumberFormat("en-NP", {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num);

  return i18n.language === "np" ? toNepaliDigits(formatted) : formatted;
}
