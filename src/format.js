export const FX = { USD: 1, EUR: 0.92, GBP: 0.78, VND: 25400 };
export const SYMBOL = { USD: "$", EUR: "€", GBP: "£", VND: "₫" };

export function toCanonical(value, unit, currency) {
  if (unit === "currency") return value / (FX[currency] || 1);
  return value;
}

export function fromCanonical(value, unit, currency) {
  if (unit === "currency") return value * (FX[currency] || 1);
  return value;
}

function trimFixed(n, digits) {
  const text = n.toFixed(digits);
  return text.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}

export function compact(n) {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  const scaled = (div, suffix) => sign + trimFixed(abs / div, 1) + suffix;
  if (abs >= 1e12) return scaled(1e12, "T");
  if (abs >= 1e9) return scaled(1e9, "B");
  if (abs >= 1e6) return scaled(1e6, "M");
  if (abs >= 1e3) return scaled(1e3, "K");
  return sign + trimFixed(abs, abs >= 100 ? 0 : 1);
}

export function formatValue(canonical, unit, opts = {}) {
  const currency = opts.currency || "USD";
  const notation = opts.notation || "compact";
  if (canonical == null || Number.isNaN(Number(canonical))) return "—";
  const n = fromCanonical(Number(canonical), unit, currency);
  if (unit === "percent") return trimFixed(n, 1) + "%";
  if (unit === "days") return trimFixed(n, n < 10 ? 1 : 0) + " days";
  if (unit === "months") return trimFixed(n, 1) + " months";
  if (unit === "score") return String(Math.round(n));
  if (unit === "ratio") return trimFixed(n, 2) + "×";
  if (unit === "currency") {
    const sym = SYMBOL[currency] || "";
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    const body = notation === "exact" ? Math.round(abs).toLocaleString("en-US") : compact(abs);
    return sign + sym + body;
  }
  const body = notation === "exact" ? Math.round(n).toLocaleString("en-US") : compact(n);
  return body;
}

export function formatDelta(current, baseline, unit) {
  if (baseline == null || !Number.isFinite(baseline) || !Number.isFinite(current)) return "—";
  if (unit === "percent" || unit === "score") {
    const d = current - baseline;
    const digits = unit === "score" ? 0 : 1;
    const text = trimFixed(Math.abs(d), digits);
    const unitLabel = unit === "percent" ? " pp" : "";
    if (Math.abs(d) < (unit === "score" ? 0.5 : 0.05)) return "Flat";
    return (d > 0 ? "+" : "−") + text + unitLabel;
  }
  if (Math.abs(baseline) < 1e-9) return "—";
  const d = (current - baseline) / Math.abs(baseline);
  if (Math.abs(d) < 0.0005) return "Flat";
  return (d > 0 ? "+" : "−") + trimFixed(Math.abs(d) * 100, 1) + "%";
}

export function isImprovement(current, baseline, higher) {
  const delta = current - baseline;
  if (Math.abs(delta) < 1e-9) return true;
  return higher ? delta > 0 : delta < 0;
}

export function parseLooseNumber(raw) {
  if (raw == null) return null;
  let s = String(raw).trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/[$,€£₫\s]/g, "").replace(/,/g, "");
  let mult = 1;
  if (s.endsWith("%")) s = s.slice(0, -1);
  if (/[kmb]$/.test(s)) {
    const suffix = s.slice(-1);
    s = s.slice(0, -1);
    mult = suffix === "k" ? 1e3 : suffix === "m" ? 1e6 : 1e9;
  }
  if (!s || s === "-" || s === "." || s === "-.") return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return n * mult;
}

export function editableNumber(canonical, unit, currency) {
  const n = fromCanonical(Number(canonical), unit, currency || "USD");
  if (unit === "percent" || unit === "months" || unit === "ratio") return trimFixed(n, 1);
  if (unit === "days") return trimFixed(n, n < 10 ? 1 : 0);
  if (unit === "score") return String(Math.round(n));
  return String(Math.round(n));
}

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}
