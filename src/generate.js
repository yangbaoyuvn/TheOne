import { AUDIENCES, findById, purposeGroupById } from "./catalog.js";
import { formatDelta, formatValue } from "./format.js";
import { comparisonPhrase, materialize, metricDef, orderedMetricIds, purposeOf, questionText } from "./model.js";
import { daysAgoLabel, periodMeta } from "./period.js";

function rngFrom(seed) {
  let h = 2166136261;
  const text = String(seed);
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function rng() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nice(n, unit) {
  if (!Number.isFinite(n)) return 0;
  if (unit === "percent") return Math.round(n * 10) / 10;
  if (unit === "score") return Math.round(n);
  if (unit === "days" || unit === "months") return Math.round(n * 10) / 10;
  if (unit === "ratio") return Math.round(n * 100) / 100;
  const abs = Math.abs(n);
  const step = abs >= 1e6 ? 10000 : abs >= 1e5 ? 1000 : abs >= 1e4 ? 100 : abs >= 100 ? 10 : 1;
  return Math.round(n / step) * step;
}

function clampValue(value, def) {
  if (def.unit === "percent" && def.base <= 100) return Math.min(99.5, Math.max(0.4, value));
  if (def.unit === "score") return Math.max(-50, Math.min(100, value));
  if (def.unit === "ratio") return Math.max(0.1, value);
  if (def.unit === "days" || def.unit === "months") return Math.max(0.2, value);
  return Math.max(0, value);
}

function makeShape(rng, count, vol) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const season = 1 + 0.08 * Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    const noise = 1 + (rng() - 0.5) * vol * 2;
    points.push(Math.max(0.2, season * noise));
  }
  return points;
}

function scaleTo(points, total, agg) {
  if (agg === "sum") {
    const sum = points.reduce((a, b) => a + b, 0) || 1;
    const factor = total / sum;
    return points.map((point) => point * factor);
  }
  const last = points[points.length - 1] || 1;
  const factor = total / last;
  return points.map((point) => point * factor);
}

export function movement(current, baseline, higher) {
  if (!Number.isFinite(current) || !Number.isFinite(baseline)) return "flat";
  const delta = current - baseline;
  const scale = Math.max(Math.abs(baseline), Math.abs(current), 1);
  if (Math.abs(delta) / scale < 0.004) return "flat";
  const improved = higher ? delta > 0 : delta < 0;
  return improved ? "up" : "down";
}

function goalDetail(kpi) {
  if (kpi.unit === "currency" || kpi.unit === "number") return `${kpi.formatted} of ${kpi.targetFormatted}`;
  return `${kpi.formatted} · plan ${kpi.targetFormatted}`;
}

function breakdownNoun(title) {
  return title.split(/ by /i)[0].toLowerCase();
}

export function openingLines(model) {
  if (!model.kpis.length) return ["Add a measure to this brief."];
  const lead = model.kpis[0];
  const watch = model.kpis.find((kpi) => kpi.tone === "down" && kpi.id !== lead.id)
    || model.kpis.find((kpi) => kpi.id !== lead.id)
    || lead;
  const breakdown = model.breakdowns[0];
  const top = breakdown?.items[0];
  const share = top ? Math.round(top.share * 100) : null;
  const leadLine = top && share
    ? `${lead.name} is ${lead.deltaText} ${lead.baselineLabel}. ${top.name} accounts for ${share}% of ${breakdownNoun(breakdown.title)}.`
    : `${lead.name} is ${lead.deltaText} ${lead.baselineLabel}.`;
  const watchLine = watch && watch.id !== lead.id
    ? `${watch.name} is the figure to watch: ${watch.deltaText} ${watch.baselineLabel}.`
    : `${lead.name} sets the tone for this ${model.periodNoun}.`;
  const frame = `${model.periodLabel} for ${model.audienceLabel.toLowerCase()}, centered on ${lead.name.toLowerCase()}.`;
  return [leadLine, watchLine, frame];
}

function buildSignals(kpis) {
  if (!kpis.length) return [];
  const ranked = [...kpis].sort((a, b) => {
    const weight = (kpi) => (kpi.tone === "down" ? 2 : kpi.tone === "flat" ? 1 : 0);
    return weight(b) - weight(a);
  });
  return ranked.slice(0, 4).map((kpi) => {
    let level = "good";
    if (kpi.tone === "down") {
      const scale = kpi.unit === "percent" || kpi.unit === "score"
        ? Math.abs(kpi.current - kpi.baseline)
        : Math.abs((kpi.current - kpi.baseline) / (kpi.baseline || 1)) * 100;
      level = scale > 8 ? "risk" : "watch";
    } else if (kpi.tone === "flat") level = "watch";
    const verb = kpi.tone === "up" ? "is ahead" : kpi.tone === "flat" ? "is flat" : "needs a look";
    return { level, name: kpi.name, text: `${kpi.name} ${verb}, ${kpi.deltaText} ${kpi.baselineLabel}.` };
  });
}

function buildFunnel(stages, rng) {
  const scale = 80 + Math.round(rng() * 420);
  const items = stages.map((stage) => ({
    name: stage.name,
    value: Math.max(1, Math.round(stage.weight * scale * (0.92 + rng() * 0.16))),
  }));
  for (let i = 1; i < items.length; i++) {
    if (items[i].value >= items[i - 1].value) {
      items[i].value = Math.max(1, Math.round(items[i - 1].value * (0.42 + rng() * 0.28)));
    }
  }
  return items.map((item, index) => ({
    ...item,
    conversion: index === 0 ? null : item.value / items[index - 1].value,
  }));
}

function cellValue(kind, rng) {
  if (kind === "percent") return Math.round((46 + rng() * 50) * 10) / 10;
  if (kind === "days") return Math.round((1 + rng() * 36) * 10) / 10;
  if (kind === "number") return Math.round(2 + rng() * 48);
  if (kind === "currency") return Math.round((40000 + rng() * 860000) / 100) * 100;
  return "";
}

function buildTable(spec, rng) {
  if (!spec) return null;
  const rows = spec.rows.map((name) => {
    const mood = rng();
    const status = mood > 0.62 ? "Ahead" : mood > 0.34 ? "On plan" : "Behind";
    const gap = status === "Ahead" ? 4 + rng() * 14 : status === "On plan" ? -1.5 + rng() * 3 : -(4 + rng() * 16);
    const record = {};
    for (const column of spec.columns) {
      if (column.kind === "text") record[column.key] = name;
      else if (column.kind === "status") record[column.key] = status;
      else if (column.key === "gap" || column.key === "change") record[column.key] = Math.round(gap * 10) / 10;
      else record[column.key] = cellValue(column.kind, rng);
    }
    return record;
  });
  return { title: spec.title, columns: spec.columns, rows };
}

function applyReadout(kpi, opts) {
  kpi.formatted = formatValue(kpi.current, kpi.unit, opts);
  kpi.baselineFormatted = formatValue(kpi.baseline, kpi.unit, opts);
  kpi.targetFormatted = formatValue(kpi.target, kpi.unit, opts);
  kpi.deltaText = formatDelta(kpi.current, kpi.baseline, kpi.unit);
  kpi.tone = movement(kpi.current, kpi.baseline, kpi.higher);
  kpi.progress = kpi.target ? Math.max(0, kpi.current / kpi.target) : 0;
}

export function buildModel(answers, options = {}) {
  const now = options.now ? new Date(options.now) : new Date();
  const brief = materialize(answers);
  const purpose = purposeOf(brief);
  if (!purpose) return null;

  const period = periodMeta(brief.period || "month", now);
  const count = Math.max(1, period.buckets.length);
  const audience = findById(AUDIENCES, brief.audience);
  const ids = orderedMetricIds(brief);
  const seed = [brief.purpose, brief.period, brief.comparison, ids.join(",")].join("|");
  const rng = rngFrom(seed);
  const opts = { currency: brief.currency || "USD", notation: brief.notation || "compact" };
  const baselineLabel = comparisonPhrase(brief.period, brief.comparison);

  const drafts = ids.map((id) => {
    const def = metricDef(brief, id);
    const change = (rng() - 0.48) * (def.swing ?? 0.14);
    const current = clampValue(nice(def.base, def.unit), def);
    let baseline;
    if (brief.comparison === "target" || brief.comparison === "forecast") {
      const ratio = def.higher ? 0.88 + rng() * 0.16 : 1.02 + rng() * 0.14;
      baseline = clampValue(nice(current * ratio, def.unit), def);
    } else {
      baseline = clampValue(nice(current / (1 + change || 1), def.unit), def);
    }
    if (!Number.isFinite(baseline) || baseline === 0) baseline = current;
    const shape = makeShape(rng, count, def.vol ?? 0.16);
    const baselineShape = makeShape(rng, count, (def.vol ?? 0.16) * 0.75);
    const target = brief.comparison === "target" || brief.comparison === "forecast"
      ? baseline
      : clampValue(nice(def.base * (def.higher ? 1.06 : 0.94), def.unit), def);
    return { id, def, current, baseline, shape, baselineShape, target, pinned: false };
  });

  if (drafts.length > 1 && drafts.every((item) => movement(item.current, item.baseline, item.def.higher) !== "down")) {
    const watch = drafts[drafts.length - 1];
    const nudged = watch.def.higher ? watch.current * 1.12 : watch.current * 0.88;
    watch.baseline = clampValue(nice(nudged, watch.def.unit), watch.def);
    if (brief.comparison === "target" || brief.comparison === "forecast") watch.target = watch.baseline;
  }

  const kpis = drafts.map((item) => {
    const pin = brief.pins?.[item.id];
    const pinned = pin != null && Number.isFinite(Number(pin));
    const current = pinned ? clampValue(Number(pin), item.def) : item.current;
    const kpi = {
      id: item.id,
      name: item.def.name,
      hint: item.def.hint,
      unit: item.def.unit,
      higher: item.def.higher,
      agg: item.def.agg,
      current,
      baseline: item.baseline,
      target: item.target,
      series: scaleTo(item.shape, current, item.def.agg),
      baselineSeries: scaleTo(item.baselineShape, item.baseline, item.def.agg),
      pinned,
      baselineLabel,
    };
    applyReadout(kpi, opts);
    return kpi;
  });

  const breakdowns = (purpose.breakdowns || []).map((spec) => {
    const source = kpis.find((kpi) => kpi.id === spec.of) || kpis[0];
    const local = rngFrom(seed + ":bd:" + spec.id);
    const weights = spec.items.map(() => 0.35 + local());
    const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
    const sliceable = source && (source.unit === "currency" || source.unit === "number");
    const items = spec.items.map((name, index) => {
      const share = weights[index] / weightSum;
      const value = sliceable ? source.current * share : share;
      return {
        name,
        share,
        value,
        formatted: sliceable ? formatValue(value, source.unit, opts) : Math.round(share * 100) + "%",
      };
    }).sort((a, b) => b.share - a.share);
    return {
      id: spec.id,
      title: spec.title,
      mix: !sliceable,
      items,
    };
  });

  const timeline = [...(purpose.timeline || [])]
    .sort((a, b) => b.daysAgo - a.daysAgo)
    .map((event) => ({ label: event.label, when: daysAgoLabel(event.daysAgo, now) }));

  const model = {
    title: (brief.title || "").trim() || purpose.titles[0],
    organization: (brief.organization || "").trim(),
    audienceLabel: audience?.label || "The team",
    purposeLabel: purpose.label,
    purposeGroup: purposeGroupById(purpose.group)?.label || "",
    purposeHint: purpose.hint,
    periodLabel: period.label,
    periodNoun: period.noun,
    asOf: period.asOf,
    comparison: brief.comparison,
    comparisonLabel: baselineLabel,
    labels: period.buckets.map((bucket) => bucket.label),
    layout: brief.layout || purpose.layout,
    theme: brief.theme || purpose.theme,
    density: brief.density || "balanced",
    chart: brief.chart || "area",
    width: brief.width || "comfortable",
    sections: (brief.sections || []).filter((id) => {
      if (id === "funnel") return Boolean(purpose.funnel?.length);
      if (id === "timeline") return Boolean(purpose.timeline?.length);
      return true;
    }),
    kpis,
    breakdowns,
    signals: buildSignals(kpis),
    goals: kpis.slice(0, 5).map((kpi) => ({
      id: kpi.id,
      name: `${kpi.name} plan`,
      progress: Math.min(1.35, kpi.progress),
      percentLabel: Math.round(kpi.progress * 100) + "%",
      detail: goalDetail(kpi),
      tone: kpi.tone,
    })),
    funnel: purpose.funnel ? buildFunnel(purpose.funnel, rngFrom(seed + ":funnel")) : null,
    timeline,
    table: buildTable(purpose.table, rngFrom(seed + ":table")),
    questions: brief.questions.map((id) => questionText(brief, id)),
    formatOpts: opts,
  };

  model.lines = openingLines(model);
  const custom = brief.touched?.headline && brief.headlineIndex == null && String(brief.headline || "").trim();
  const index = Number.isInteger(brief.headlineIndex) ? brief.headlineIndex : 0;
  model.headline = custom || model.lines[index] || model.lines[0];
  return model;
}

export function suggestModel(answers, options) {
  const brief = materialize(answers);
  brief.pins = {};
  brief.pinDraft = {};
  return buildModel(brief, options);
}
