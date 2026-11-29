import i18n from "../i18n/config";
import { toNepaliDigits } from "./toNepaliDigits";

export function formatCurrency(value) {
  const amount = Number(value || 0);

  const formatted = new Intl.NumberFormat("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return i18n.language === "np" ? toNepaliDigits(formatted) : formatted;
}
