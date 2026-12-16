import { sparkline, trendChart } from "./charts.js";
import { esc, formatValue } from "./format.js";
import { buildModel } from "./generate.js";

const LAYOUTS = {
  executive: [["kpis"], ["trend", "alerts"], ["breakdown", "goals"], ["funnel", "timeline"], ["table"]],
  analytical: [["kpis"], ["trend", "breakdown"], ["funnel", "goals"], ["table"], ["alerts", "timeline"]],
  operational: [["kpis"], ["alerts", "goals"], ["table"], ["trend", "breakdown"], ["funnel", "timeline"]],
  narrative: [["kpis"], ["trend", "breakdown"], ["goals", "alerts"], ["funnel", "timeline"], ["table"]],
  compact: [["kpis"], ["trend", "breakdown", "alerts"], ["goals", "table"], ["funnel", "timeline"]],
};

function rowsFor(layout, sections) {
  const groups = LAYOUTS[layout] || LAYOUTS.executive;
  return groups.map((group) => {
    const items = group.filter((id) => id === "kpis" || sections.includes(id));
    if (!items.length) return null;
    const span = Math.floor(12 / items.length);
    return items.map((type, index) => ({
      type,
      span: index === items.length - 1 ? 12 - span * (items.length - 1) : span,
    }));
  }).filter(Boolean);
}

export function renderDashboard(state) {
  const model = buildModel(state.answers);
  if (!model) {
    return `<div class="dash"><p class="empty">Finish the brief to draw a dashboard.</p></div>`;
  }
  const pinned = model.kpis.filter((kpi) => kpi.pinned).length;
  const illustrative = pinned === 0
    ? "Illustrative figures, composed from your brief."
    : pinned === model.kpis.length
      ? "Headline figures you entered. Comparisons and the mix are illustrative."
      : "Some headline figures are yours. The rest, and every comparison, are illustrative.";
  const questions = model.questions.length
    ? `For ${model.audienceLabel.toLowerCase()}. It answers: ${model.questions.join(" ")}`
    : `For ${model.audienceLabel.toLowerCase()}.`;

  return `<div class="dash${state.present ? " is-present" : ""}" data-theme="${esc(model.theme)}" data-density="${esc(model.density)}" data-layout="${esc(model.layout)}" data-width="${esc(model.width)}">
    <header class="mast">
      <div class="mast-copy">
        ${model.organization ? `<p class="eyebrow">${esc(model.organization)}</p>` : `<p class="eyebrow">Northline</p>`}
        <h1>${esc(model.title)}</h1>
        <p class="deck">${esc(model.headline)}</p>
      </div>
      <div class="mast-side">
        <p class="period">${esc(model.periodLabel)}</p>
        <p class="meta">${esc(model.purposeGroup)}</p>
        <p class="meta">${esc(model.audienceLabel)} · ${esc(model.comparisonLabel)}</p>
        <p class="asof">As of ${esc(model.asOf)}</p>
        <div class="tools">
          <button type="button" class="btn ghost hide-present" data-action="revise">Revise brief</button>
          <button type="button" class="btn ghost hide-present" data-action="print">Print</button>
          <button type="button" class="btn ghost hide-present" data-action="new-brief">New brief</button>
          <button type="button" class="btn primary hide-present" data-action="present">Present</button>
        </div>
      </div>
    </header>
    <button type="button" class="btn exit-present" data-action="exit-present">Exit</button>
    ${model.kpis.length ? `<div class="grid">${rowsFor(model.layout, model.sections).map((row) => row.map((cell) => `<section class="cell" style="grid-column: span ${cell.span}">${renderCell(cell.type, model, state)}</section>`).join("")).join("")}</div>` : `<p class="empty">Add a measure in the brief to fill this page.</p>`}
    <footer class="colophon">
      <p>${esc(questions)}</p>
      <p>${esc(illustrative)}</p>
    </footer>
  </div>`;
}

function renderCell(type, model, state) {
  switch (type) {
    case "kpis":
      return `<div class="kpis">${model.kpis.map((kpi) => kpiCard(kpi)).join("")}</div>`;
    case "trend":
      return trendCard(model, state);
    case "breakdown":
      return breakdownCard(model, state);
    case "alerts":
      return alertsCard(model);
    case "goals":
      return goalsCard(model);
    case "funnel":
      return funnelCard(model);
    case "timeline":
      return timelineCard(model);
    case "table":
      return tableCard(model);
    default:
      return "";
  }
}

function kpiCard(kpi) {
  return `<article class="card kpi">
    <header>
      <h2>${esc(kpi.name)}</h2>
      ${kpi.pinned ? '<span class="tag">Entered</span>' : ""}
    </header>
    <p class="value">${esc(kpi.formatted)}</p>
    <p class="delta ${esc(kpi.tone)}">${esc(kpi.deltaText)} <span>${esc(kpi.baselineLabel)}</span></p>
    ${sparkline(kpi.series, kpi.id)}
  </article>`;
}

function trendCard(model, state) {
  const current = model.kpis.find((kpi) => kpi.id === state.ui.trendId) || model.kpis[0];
  const tabs = model.kpis.length > 1
    ? `<div class="tabs" role="tablist">${model.kpis.map((kpi) => `<button type="button" data-action="trend" data-value="${esc(kpi.id)}" aria-pressed="${kpi.id === current.id ? "true" : "false"}">${esc(kpi.name)}</button>`).join("")}</div>`
    : "";
  const legendName = model.comparison === "target" || model.comparison === "forecast" ? "Plan line" : "Comparison";
  const caption = current.agg === "sum"
    ? `${current.name} in each part of the period. The headline number is the total.`
    : `${current.name} through the period. The headline number is the latest reading.`;
  return `<article class="card chart-card">
    <header class="card-head">
      <div><h2>${esc(current.name)}</h2><p>${esc(caption)}</p></div>
      ${tabs}
    </header>
    <div class="legend"><span><i class="key-line"></i> This period</span><span><i class="${model.comparison === "target" || model.comparison === "forecast" ? "key-target" : "key-ghost"}"></i> ${esc(legendName)}</span></div>
    ${trendChart(current, model.labels, { type: model.chart, comparison: model.comparison, formatOpts: model.formatOpts })}
  </article>`;
}

function breakdownCard(model, state) {
  const current = model.breakdowns.find((item) => item.id === state.ui.breakdownId) || model.breakdowns[0];
  if (!current) return "";
  const tabs = model.breakdowns.length > 1
    ? `<div class="tabs">${model.breakdowns.map((item) => `<button type="button" data-action="breakdown" data-value="${esc(item.id)}" aria-pressed="${item.id === current.id ? "true" : "false"}">${esc(item.title)}</button>`).join("")}</div>`
    : "";
  const max = current.items[0]?.share || 1;
  return `<article class="card">
    <header class="card-head">
      <div><h2>${esc(current.title)}</h2><p>${current.mix ? "Illustrative mix." : "Illustrative split of the headline figure."}</p></div>
      ${tabs}
    </header>
    <div class="bars">${current.items.map((item) => `<div class="bar-row">
      <span>${esc(item.name)}</span>
      <span class="track"><span style="width:${Math.max(4, (item.share / max) * 100).toFixed(1)}%"></span></span>
      <span class="num">${esc(item.formatted)}</span>
    </div>`).join("")}</div>
  </article>`;
}

function alertsCard(model) {
  if (!model.signals.length) return "";
  return `<article class="card">
    <header class="card-head"><div><h2>Signals</h2><p>Drawn from the measures on this page.</p></div></header>
    <ul class="signals">${model.signals.map((signal) => `<li class="${esc(signal.level)}"><i></i><span>${esc(signal.text)}</span></li>`).join("")}</ul>
  </article>`;
}

function goalsCard(model) {
  if (!model.goals.length) return "";
  return `<article class="card">
    <header class="card-head"><div><h2>Against the plan</h2><p>Each measure beside its illustrative plan.</p></div></header>
    <div class="goals">${model.goals.map((goal) => `<div class="goal">
      <div class="goal-top"><span>${esc(goal.name)}</span><span class="num">${esc(goal.percentLabel)}</span></div>
      <div class="track"><span class="${esc(goal.tone)}" style="width:${Math.min(100, goal.progress * 100).toFixed(1)}%"></span></div>
      <p>${esc(goal.detail)}</p>
    </div>`).join("")}</div>
  </article>`;
}

function funnelCard(model) {
  if (!model.funnel?.length) return "";
  const first = model.funnel[0].value || 1;
  return `<article class="card">
    <header class="card-head"><div><h2>Funnel</h2><p>Illustrative volume and step conversion.</p></div></header>
    <div class="funnel">${model.funnel.map((stage) => `<div class="funnel-row">
      <span>${esc(stage.name)}</span>
      <span class="track"><span style="width:${Math.max(6, (stage.value / first) * 100).toFixed(1)}%"></span></span>
      <span class="num">${esc(formatValue(stage.value, "number", model.formatOpts))}${stage.conversion == null ? "" : ` <em>${Math.round(stage.conversion * 100)}%</em>`}</span>
    </div>`).join("")}</div>
  </article>`;
}

function timelineCard(model) {
  if (!model.timeline.length) return "";
  return `<article class="card">
    <header class="card-head"><div><h2>Around this page</h2></div></header>
    <ol class="timeline">${model.timeline.map((event) => `<li><span>${esc(event.when)}</span><span>${esc(event.label)}</span></li>`).join("")}</ol>
  </article>`;
}

function tableCard(model) {
  const table = model.table;
  if (!table) return "";
  const head = table.columns.map((column) => `<th class="${column.kind === "text" || column.kind === "status" ? "" : "num"}">${esc(column.label)}</th>`).join("");
  const body = table.rows.map((row) => `<tr>${table.columns.map((column) => `<td class="${column.kind === "text" || column.kind === "status" ? "" : "num"}">${formatCell(row[column.key], column, model.formatOpts)}</td>`).join("")}</tr>`).join("");
  return `<article class="card table-card">
    <header class="card-head"><div><h2>${esc(table.title)}</h2><p>Illustrative detail, not a tie-out to the headline.</p></div></header>
    <div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
  </article>`;
}

function formatCell(value, column, opts) {
  if (column.kind === "status") {
    const tone = value === "Ahead" ? "good" : value === "Behind" ? "bad" : "watch";
    return `<span class="pill ${tone}"><i></i>${esc(value)}</span>`;
  }
  if (column.kind === "text") return esc(value);
  if (column.kind === "percent") {
    const n = Number(value);
    const abs = Math.abs(n).toFixed(1).replace(/\.0$/, "");
    if (column.key === "gap" || column.key === "change") {
      if (Math.abs(n) < 0.05) return "Flat";
      return `${n > 0 ? "+" : "−"}${abs}%`;
    }
    return `${abs}%`;
  }
  const unit = column.kind === "currency" ? "currency" : column.kind === "days" ? "days" : "number";
  return esc(formatValue(value, unit, opts));
}
