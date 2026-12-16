import {
  AUDIENCES,
  CHARTS,
  COMPARISONS,
  CURRENCIES,
  DENSITIES,
  LAYOUTS,
  NOTATIONS,
  PERIODS,
  PURPOSE_GROUPS,
  PURPOSES,
  SECTIONS,
  STEPS,
  THEMES,
  WIDTHS,
  findById,
  purposeById,
} from "./catalog.js";
import { parseLooseNumber } from "./format.js";

const FILL_ORDER = [
  "audience",
  "title",
  "period",
  "comparison",
  "layout",
  "theme",
  "questions",
  "metrics",
  "sections",
  "chart",
  "width",
  "density",
  "currency",
  "notation",
];

export function createAnswers() {
  return {
    purpose: "",
    audience: "",
    title: "",
    organization: "",
    period: "",
    comparison: "",
    questions: [],
    customQuestions: [],
    metrics: [],
    customMetrics: [],
    pins: {},
    pinDraft: {},
    layout: "",
    sections: [],
    theme: "",
    density: "",
    chart: "",
    width: "",
    currency: "",
    notation: "",
    headline: "",
    headlineIndex: null,
    touched: {},
  };
}

export function normalizeAnswers(raw) {
  const base = createAnswers();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    questions: Array.isArray(raw.questions) ? raw.questions : [],
    customQuestions: Array.isArray(raw.customQuestions) ? raw.customQuestions : [],
    metrics: Array.isArray(raw.metrics) ? raw.metrics : [],
    customMetrics: Array.isArray(raw.customMetrics) ? raw.customMetrics : [],
    sections: Array.isArray(raw.sections) ? raw.sections : [],
    pins: raw.pins && typeof raw.pins === "object" ? raw.pins : {},
    pinDraft: raw.pinDraft && typeof raw.pinDraft === "object" ? raw.pinDraft : {},
    touched: raw.touched && typeof raw.touched === "object" ? raw.touched : {},
    headlineIndex: Number.isInteger(raw.headlineIndex) ? raw.headlineIndex : null,
  };
}

function touched(answers, key) {
  return Boolean(answers.touched?.[key]);
}

export function purposeOf(answers) {
  return purposeById(answers.purpose);
}

export function recommendedQuestions(purpose, audience) {
  if (!purpose) return [];
  let list = purpose.questions.filter((item) => !item.fit || item.fit.includes(audience) || audience === "self");
  if (list.length < 2) list = purpose.questions;
  return list.slice(0, 3).map((item) => item.id);
}

export function recommendedMetrics(purpose, audience) {
  if (!purpose) return [];
  const cap = ["board", "investors", "clients"].includes(audience) ? 4 : 5;
  let list = purpose.kpis.filter((item) => audience === "self" || item.fit.includes(audience));
  if (list.length < 3) {
    for (const item of purpose.kpis) {
      if (!list.includes(item)) list.push(item);
      if (list.length >= 3) break;
    }
  }
  return list.slice(0, cap).map((item) => item.id);
}

export function suggestedPeriod(purpose, audience) {
  if (audience === "board" || audience === "investors") return "quarter";
  if (purpose?.id === "operations") return "week";
  if (purpose?.id === "project") return "week";
  return "month";
}

export function suggestedComparison(purpose, audience) {
  if (audience === "board" || audience === "investors") return "yoy";
  if (purpose?.id === "finance" || purpose?.id === "sales") return "target";
  if (purpose?.id === "operations") return "previous";
  return "previous";
}

export function suggestedChart(layout) {
  return { executive: "area", analytical: "line", operational: "bar", narrative: "area", compact: "line" }[layout] || "area";
}

export function suggestedWidth(layout) {
  return layout === "analytical" || layout === "operational" || layout === "compact" ? "wide" : "comfortable";
}

export function defaultSections(layout, purpose) {
  const map = {
    executive: ["trend", "breakdown", "alerts"],
    analytical: ["trend", "breakdown", "table", "goals"],
    operational: ["alerts", "table", "goals", "timeline", "trend"],
    narrative: ["trend", "breakdown", "goals"],
    compact: ["trend", "breakdown", "alerts", "table"],
  };
  const wanted = map[layout] || map.executive;
  return wanted.filter((id) => sectionAvailable(id, purpose));
}

export function sectionAvailable(id, purpose) {
  if (id === "funnel") return Boolean(purpose?.funnel?.length);
  if (id === "timeline") return Boolean(purpose?.timeline?.length);
  return SECTIONS.some((item) => item.id === id);
}

export function titleSuggestions(answers) {
  const purpose = purposeOf(answers);
  if (!purpose) return [];
  const month = new Date().toLocaleString("en", { month: "long" });
  const [a, b, c] = purpose.titles;
  return [a, b, `${month} ${c}`];
}

export function organizationSuggestions(answers) {
  const audience = findById(AUDIENCES, answers.audience);
  const chips = ["Internal"];
  if (audience && audience.id !== "self") chips.push(audience.label);
  if (answers.audience === "clients") chips.push("Client review");
  return chips;
}

export function suggest(key, answers) {
  const purpose = purposeOf(answers);
  const audience = answers.audience || purpose?.audience || "executives";
  switch (key) {
    case "audience":
      return purpose?.audience || "executives";
    case "title":
      return titleSuggestions(answers)[0] || "";
    case "organization":
      return "";
    case "period":
      return suggestedPeriod(purpose, audience);
    case "comparison":
      return suggestedComparison(purpose, audience);
    case "questions":
      return recommendedQuestions(purpose, audience);
    case "metrics":
      return recommendedMetrics(purpose, audience);
    case "layout":
      return purpose?.layout || "executive";
    case "theme":
      return purpose?.theme || "midnight";
    case "sections":
      return defaultSections(answers.layout || purpose?.layout || "executive", purpose);
    case "chart":
      return suggestedChart(answers.layout || purpose?.layout || "executive");
    case "width":
      return suggestedWidth(answers.layout || purpose?.layout || "executive");
    case "density":
      return "balanced";
    case "currency":
      return "USD";
    case "notation":
      return "compact";
    default:
      return undefined;
  }
}

export function fillField(answers, key) {
  if (touched(answers, key)) return;
  const value = suggest(key, answers);
  if (value !== undefined) answers[key] = Array.isArray(value) ? [...value] : value;
}

export function fillGaps(answers) {
  if (!answers.purpose) return;
  for (const key of FILL_ORDER) fillField(answers, key);
  const purpose = purposeOf(answers);
  answers.sections = (answers.sections || []).filter((id) => sectionAvailable(id, purpose));
  answers.metrics = (answers.metrics || []).filter((id) => metricExists(answers, id));
  answers.questions = (answers.questions || []).filter((id) => questionExists(answers, id));
}

export function materialize(answers) {
  const copy = normalizeAnswers(structuredClone(answers));
  fillGaps(copy);
  return copy;
}

export function afterChange(answers, key) {
  answers.touched = { ...answers.touched, [key]: true };
  if (key === "purpose") {
    for (const field of FILL_ORDER) fillField(answers, field);
    const purpose = purposeOf(answers);
    answers.sections = answers.sections.filter((id) => sectionAvailable(id, purpose));
    answers.metrics = answers.metrics.filter((id) => metricExists(answers, id));
    answers.questions = answers.questions.filter((id) => questionExists(answers, id));
    if (!answers.metrics.length) {
      answers.touched.metrics = false;
      fillField(answers, "metrics");
    }
    if (!answers.questions.length) {
      answers.touched.questions = false;
      fillField(answers, "questions");
    }
  }
  if (key === "audience") {
    fillField(answers, "period");
    fillField(answers, "comparison");
    fillField(answers, "questions");
    fillField(answers, "metrics");
  }
  if (key === "layout") {
    fillField(answers, "sections");
    fillField(answers, "chart");
    fillField(answers, "width");
  }
}

export function acceptSuggestions(answers) {
  fillGaps(answers);
  for (const key of ["purpose", ...FILL_ORDER, "organization"]) {
    answers.touched = { ...answers.touched, [key]: true };
  }
}

function metricExists(answers, id) {
  const purpose = purposeOf(answers);
  if (purpose?.kpis.some((item) => item.id === id)) return true;
  return answers.customMetrics.some((item) => item.id === id);
}

function questionExists(answers, id) {
  const purpose = purposeOf(answers);
  if (purpose?.questions.some((item) => item.id === id)) return true;
  return answers.customQuestions.some((item) => item.id === id);
}

export function questionText(answers, id) {
  const purpose = purposeOf(answers);
  const found = purpose?.questions.find((item) => item.id === id);
  if (found) return found.text;
  return answers.customQuestions.find((item) => item.id === id)?.text || id;
}

export function metricDef(answers, id) {
  const purpose = purposeOf(answers);
  const found = purpose?.kpis.find((item) => item.id === id);
  if (found) return found;
  const custom = answers.customMetrics.find((item) => item.id === id);
  if (!custom) return null;
  return {
    id: custom.id,
    name: custom.name,
    hint: "Added in the brief",
    unit: "number",
    agg: "last",
    higher: true,
    base: 100 + (hash(custom.name) % 900),
    vol: 0.18,
    swing: 0.16,
    fit: [],
    custom: true,
  };
}

export function orderedMetricIds(answers) {
  const purpose = purposeOf(answers);
  const catalogIds = purpose ? purpose.kpis.map((item) => item.id) : [];
  const customIds = answers.customMetrics.map((item) => item.id);
  return [...catalogIds, ...customIds].filter((id) => answers.metrics.includes(id));
}

function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export function comparisonPhrase(periodId, comparisonId) {
  if (comparisonId === "target") return "vs plan";
  if (comparisonId === "forecast") return "vs forecast";
  if (comparisonId === "yoy") return "vs last year";
  return {
    today: "vs yesterday",
    week: "vs prior week",
    month: "vs prior month",
    quarter: "vs prior quarter",
    year: "vs prior year",
    trailing: "vs prior 12 months",
  }[periodId] || "vs previous period";
}

export function isStepValid(answers, stepId) {
  switch (stepId) {
    case "purpose":
      return Boolean(answers.purpose);
    case "audience":
      return Boolean(answers.audience);
    case "identity":
      return Boolean(answers.title && answers.title.trim());
    case "time":
      return Boolean(answers.period && answers.comparison);
    case "questions":
      return answers.questions.length > 0;
    case "metrics":
      return answers.metrics.length > 0;
    case "figures": {
      const selected = new Set(answers.metrics);
      return Object.entries(answers.pinDraft || {}).every(([id, raw]) => {
        if (!selected.has(id)) return true;
        return String(raw).trim() === "" || parseLooseNumber(raw) != null;
      });
    }
    case "composition":
      return Boolean(answers.layout);
    case "format":
      return Boolean(answers.theme && answers.density && answers.chart && answers.width && answers.currency && answers.notation);
    case "review":
      return Boolean(answers.purpose && answers.title && answers.title.trim() && answers.metrics.length);
    default:
      return false;
  }
}

export function stepIndex(id) {
  return STEPS.findIndex((step) => step.id === id);
}

export function lookupBundle() {
  return { PURPOSE_GROUPS, PURPOSES, AUDIENCES, PERIODS, COMPARISONS, LAYOUTS, THEMES, DENSITIES, CHARTS, WIDTHS, CURRENCIES, NOTATIONS, SECTIONS, STEPS };
}
