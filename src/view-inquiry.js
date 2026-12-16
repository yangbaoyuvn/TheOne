import {
  comparisonPhrase,
  isStepValid,
  lookupBundle,
  metricDef,
  organizationSuggestions,
  orderedMetricIds,
  purposeOf,
  questionText,
  sectionAvailable,
  suggest,
  titleSuggestions,
} from "./model.js";
import { editableNumber, esc, formatValue, parseLooseNumber, SYMBOL } from "./format.js";
import { buildModel, suggestModel } from "./generate.js";
import { purposeGroupById } from "./catalog.js";
import { periodMeta } from "./period.js";

const COPY = {
  purpose: {
    title: "What should this dashboard help someone do?",
    lede: "Four decisions. Under each one, pick the page this dashboard should be. The measures and the layout follow from that.",
  },
  audience: {
    title: "Who is it for?",
    lede: "The audience changes which questions and measures are suggested.",
  },
  identity: {
    title: "What should the page be called?",
    lede: "A name, and whose numbers these are. A suggestion is ready if you want it.",
  },
  time: {
    title: "What period should it cover?",
    lede: "The page will say this plainly, and the trend will follow it.",
  },
  questions: {
    title: "Which questions must it answer?",
    lede: "Pick the decisions this page is responsible for. Add one if it isn’t listed.",
  },
  metrics: {
    title: "Which measures belong on the first screen?",
    lede: "Suggested for this audience. Keep them, or cut down to what the room will actually use.",
  },
  figures: {
    title: "What should each headline number be?",
    lede: "Suggested figures are filled in. Change any you already know. Leave the rest, and the page keeps a coherent illustration. Comparisons stay illustrative.",
  },
  composition: {
    title: "How should the page be composed?",
    lede: "A layout is suggested from the purpose. Sections follow it until you change them.",
  },
  format: {
    title: "How should it look and read?",
    lede: "Theme, density, chart, width, and the way figures are written.",
  },
  review: {
    title: "Does this brief sound right?",
    lede: "This is the whole input. Change any line, pick the opening sentence, then build the page.",
  },
};

function icon(id) {
  const paths = {
    executive: "M4 17h16M7 17V9h2.5v8M11 17V6h2.5v11M15.2 17v-5H18V17",
    briefing: "M6 5h12v14H6zM9 9h6M9 12h6M9 15h4",
    sales: "M4 16.5 9 11l3 3 7.5-8",
    product: "M12 4.5 18.5 8 12 11.5 5.5 8 12 4.5ZM5.5 12 12 15.5 18.5 12M5.5 16 12 19.5 18.5 16",
    operations: "M5 7h14M5 12h14M5 17h9",
    finance: "M6 17V7M10 17V11M14 17V9M18 17V5",
    marketing: "M5 12h4l2-5 3 10 2-5h3",
    project: "M5 6.5h6M5 12h14M5 17.5h10M16 6.5l2 2 3-3.5",
    team: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16.5 11.5a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8ZM4.5 18.5c.4-2.2 2-3.5 3.5-3.5s3.1 1.3 3.5 3.5M13 18.5c.3-1.6 1.4-2.7 2.8-2.7 1.2 0 2.2.8 2.7 2.2",
    success: "M12 18s-6-3.6-6-7.2A3.2 3.2 0 0 1 12 8a3.2 3.2 0 0 1 6 2.8C18 14.4 12 18 12 18",
    retail: "M4 10 12 5l8 5M6 10v8h12v-8",
    supply: "M4 8h10v8H4zM14 11h4l2 2.5V16h-6M7.2 16.8a1.1 1.1 0 1 0 .1 0M16.2 16.8a1.1 1.1 0 1 0 .1 0",
  };
  return `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id] || paths.executive}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
}

function wire(kind) {
  const count = { exec: 6, analytical: 4, ops: 5, story: 4, compact: 6 }[kind] || 4;
  const blocks = Array.from({ length: count }, () => "<i></i>").join("");
  return `<span class="wire wire-${kind}" aria-hidden="true">${blocks}</span>`;
}

function choice({ label, hint, pressed, suggested, action, field, value, media = "", stack = false }) {
  return `<button type="button" class="choice${stack ? " stack" : ""}" data-action="${action}" data-field="${esc(field)}" data-value="${esc(value)}" aria-pressed="${pressed ? "true" : "false"}">
    ${media}
    <span class="choice-copy">
      <span class="choice-top">
        <span class="choice-label">${esc(label)}</span>
        ${suggested ? '<span class="tag">Suggested</span>' : ""}
      </span>
      ${hint ? `<span class="choice-hint">${esc(hint)}</span>` : ""}
    </span>
  </button>`;
}

function grid(items, columns = "") {
  return `<div class="choices ${columns}">${items.join("")}</div>`;
}

function group(title, help, body, className = "") {
  return `<section class="group${className ? ` ${className}` : ""}"><h2>${esc(title)}</h2>${help ? `<p class="help">${esc(help)}</p>` : ""}<div class="group-body">${body}</div></section>`;
}

function singleGrid(list, field, answers, { mediaFor, stack = false, columns = "" } = {}) {
  const current = answers[field];
  const suggested = suggest(field, answers);
  return grid(list.map((item) => choice({
    label: item.label,
    hint: item.hint,
    pressed: current === item.id,
    suggested: suggested === item.id,
    action: "choose",
    field,
    value: item.id,
    stack,
    media: mediaFor ? mediaFor(item) : "",
  })), columns);
}

export function renderInquiry(state) {
  const { STEPS, PURPOSE_GROUPS, PURPOSES, AUDIENCES, PERIODS, COMPARISONS, LAYOUTS, THEMES, DENSITIES, CHARTS, WIDTHS, CURRENCIES, NOTATIONS, SECTIONS } = lookupBundle();
  const step = STEPS[state.step];
  const answers = state.answers;
  const copy = COPY[step.id];
  const valid = isStepValid(answers, step.id);
  const total = String(STEPS.length).padStart(2, "0");
  const index = String(state.step + 1).padStart(2, "0");

  const rail = STEPS.map((item, i) => {
    const locked = i > 0 && !answers.purpose;
    const current = i === state.step;
    const done = !current && item.fields.some((field) => answers.touched?.[field]);
    return `<button type="button" class="rail-step" data-action="goto" data-step="${i}" ${locked ? "disabled" : ""} ${current ? 'aria-current="step"' : ""} data-done="${done ? "true" : "false"}">
      <span class="idx">${String(i + 1).padStart(2, "0")}</span>
      <span>${esc(item.label)}</span>
    </button>`;
  }).join("");

  const note = footerNote(step, answers, valid);
  const primary = step.id === "review"
    ? `<button type="button" class="btn primary" data-action="build" ${valid ? "" : "disabled"}>Build the dashboard</button>`
    : `<button type="button" class="btn primary" data-action="next" ${valid ? "" : "disabled"}>Continue</button>`;

  return `<div class="shell">
    <aside class="rail">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"></span>
        <div>
          <strong>Northline</strong>
          <em>Ask first. Then draw the page.</em>
        </div>
      </div>
      <nav aria-label="Brief">${rail}</nav>
      <button type="button" class="texty danger" data-action="new-brief">New brief</button>
    </aside>
    <div class="main">
      <div class="stage">
        <p class="kicker">${index} / ${total} · ${esc(step.label)}</p>
        <h1>${esc(copy.title)}</h1>
        <p class="lede">${esc(copy.lede)}</p>
        <div class="step-body">${renderStep(step.id, answers, { PURPOSE_GROUPS, PURPOSES, AUDIENCES, PERIODS, COMPARISONS, LAYOUTS, THEMES, DENSITIES, CHARTS, WIDTHS, CURRENCIES, NOTATIONS, SECTIONS })}</div>
      </div>
      <footer class="footer">
        <button type="button" class="btn ghost" data-action="back" ${state.step === 0 ? "disabled" : ""}>Back</button>
        <div class="footer-note">
          <p>${esc(note)}</p>
          ${answers.purpose && step.id !== "review" ? `<button type="button" class="texty" data-action="accept">Use the suggested brief</button>` : ""}
        </div>
        ${primary}
      </footer>
    </div>
  </div>`;
}

function renderPurposes(groups, purposes, answers) {
  return (groups || []).map((kind) => {
    const cards = purposes.filter((item) => item.group === kind.id).map((item) => choice({
      label: item.label,
      hint: item.hint,
      pressed: answers.purpose === item.id,
      suggested: false,
      action: "choose",
      field: "purpose",
      value: item.id,
      media: icon(item.id),
    }));
    if (!cards.length) return "";
    return group(kind.label, kind.note, grid(cards), "category");
  }).join("");
}

function purposeLine(answers) {
  const purpose = purposeOf(answers);
  if (!purpose) return "—";
  const kind = purposeGroupById(purpose.group);
  return kind ? `${kind.label} · ${purpose.label}` : purpose.label;
}

function footerNote(step, answers, valid) {
  if (!valid) {
    if (step.id === "questions" || step.id === "metrics") return "Select at least one.";
    if (step.id === "identity") return "Give the page a name to continue.";
    if (step.id === "figures") return "Use a number such as 2400000 or 2.4M, or clear the field.";
    return "Choose one to continue.";
  }
  return "A suggestion is in place. Change anything you like.";
}

function renderStep(id, answers, lists) {
  switch (id) {
    case "purpose":
      return renderPurposes(lists.PURPOSE_GROUPS, lists.PURPOSES, answers);
    case "audience":
      return singleGrid(lists.AUDIENCES, "audience", answers);
    case "identity":
      return `${identityFields(answers)}`;
    case "time":
      return [
        group("Period", "", singleGrid(lists.PERIODS, "period", answers)),
        group("Compared with", "", singleGrid(lists.COMPARISONS, "comparison", answers)),
      ].join("");
    case "questions":
      return questionStep(answers);
    case "metrics":
      return metricStep(answers);
    case "figures":
      return figureStep(answers);
    case "composition":
      return [
        group("Layout", "", singleGrid(lists.LAYOUTS, "layout", answers, {
          stack: true,
          mediaFor: (item) => wire(item.wire),
        })),
        group("Sections", "Turn off anything the page doesn’t need.", sectionStep(answers, lists.SECTIONS)),
      ].join("");
    case "format":
      return [
        group("Theme", "", singleGrid(lists.THEMES, "theme", answers, {
          mediaFor: (item) => `<span class="swatch" style="--swatch:${item.swatch[0]};--swatch-ink:${item.swatch[1]}"></span>`,
        })),
        group("Density", "", singleGrid(lists.DENSITIES, "density", answers, { columns: "cols-3" })),
        group("Trend", "", singleGrid(lists.CHARTS, "chart", answers, { columns: "cols-3" })),
        group("Canvas", "", singleGrid(lists.WIDTHS, "width", answers, { columns: "cols-2" })),
        group("Figures", "", `<div class="format-row">
          <div><span class="mini-label">Currency</span>${segment(lists.CURRENCIES, "currency", answers)}</div>
          <div><span class="mini-label">Writing</span>${segment(lists.NOTATIONS, "notation", answers)}</div>
        </div>`),
      ].join("");
    case "review":
      return reviewStep(answers);
    default:
      return "";
  }
}

function identityFields(answers) {
  const titles = titleSuggestions(answers);
  const suggestedTitle = suggest("title", answers);
  const orgs = organizationSuggestions(answers);
  return `${group("Name", "", `
    <label class="field">
      <span>Dashboard name</span>
      <input data-field="title" value="${esc(answers.title)}" maxlength="80" placeholder="Operating review">
    </label>
    <div class="chips">${titles.map((title) => `<button type="button" class="chip" data-action="fill" data-field="title" data-value="${esc(title)}" aria-pressed="${answers.title === title ? "true" : "false"}">${esc(title)}${title === suggestedTitle ? ' <span class="tag">Suggested</span>' : ""}</button>`).join("")}</div>
  `)}
  ${group("Whose numbers are these?", "Optional. It appears above the title.", `
    <label class="field">
      <span>Organization or team</span>
      <input data-field="organization" value="${esc(answers.organization)}" maxlength="80" placeholder="Company, team, or client">
    </label>
    <div class="chips">
      <button type="button" class="chip" data-action="fill" data-field="organization" data-value="" aria-pressed="${answers.organization.trim() === "" ? "true" : "false"}">Leave unnamed</button>
      ${orgs.map((org) => `<button type="button" class="chip" data-action="fill" data-field="organization" data-value="${esc(org)}" aria-pressed="${answers.organization === org ? "true" : "false"}">${esc(org)}</button>`).join("")}
    </div>
  `)}`;
}

function questionStep(answers) {
  const purpose = purposeOf(answers);
  const suggested = new Set(suggest("questions", answers) || []);
  const items = (purpose?.questions || []).map((item) => choice({
    label: item.text,
    hint: "",
    pressed: answers.questions.includes(item.id),
    suggested: suggested.has(item.id),
    action: "toggle",
    field: "questions",
    value: item.id,
  }));
  const custom = answers.customQuestions.map((item) => `<div class="custom-row">
    <span>${esc(item.text)}</span>
    <button type="button" data-action="toggle" data-field="questions" data-value="${esc(item.id)}" aria-pressed="${answers.questions.includes(item.id) ? "true" : "false"}">${answers.questions.includes(item.id) ? "Included" : "Excluded"}</button>
    <button type="button" class="texty" data-action="remove-custom" data-kind="question" data-value="${esc(item.id)}">Remove</button>
  </div>`);
  return `${grid(items, "stack-list")}
    ${custom.length ? `<div class="custom-list">${custom.join("")}</div>` : ""}
    <form class="add-form" data-form="question">
      <input name="text" maxlength="140" placeholder="Add a question of your own" aria-label="Add a question">
      <button type="submit" class="btn ghost">Add</button>
    </form>`;
}

function metricStep(answers) {
  const purpose = purposeOf(answers);
  const suggested = new Set(suggest("metrics", answers) || []);
  const opts = { currency: answers.currency || "USD", notation: "compact" };
  const items = (purpose?.kpis || []).map((item) => {
    const scale = formatValue(item.base, item.unit, opts);
    return choice({
      label: item.name,
      hint: `${item.hint} · about ${scale}`,
      pressed: answers.metrics.includes(item.id),
      suggested: suggested.has(item.id),
      action: "toggle",
      field: "metrics",
      value: item.id,
    });
  });
  const custom = answers.customMetrics.map((item) => `<div class="custom-row">
    <span>${esc(item.name)}</span>
    <button type="button" data-action="toggle" data-field="metrics" data-value="${esc(item.id)}" aria-pressed="${answers.metrics.includes(item.id) ? "true" : "false"}">${answers.metrics.includes(item.id) ? "Included" : "Excluded"}</button>
    <button type="button" class="texty" data-action="remove-custom" data-kind="metric" data-value="${esc(item.id)}">Remove</button>
  </div>`);
  return `${grid(items)}
    ${custom.length ? `<div class="custom-list">${custom.join("")}</div>` : ""}
    <form class="add-form" data-form="metric">
      <input name="name" maxlength="60" placeholder="Add a measure" aria-label="Add a measure">
      <button type="submit" class="btn ghost">Add</button>
    </form>`;
}

function figureStep(answers) {
  const preview = suggestModel(answers);
  if (!preview || !preview.kpis.length) return `<p class="help">Select a measure first.</p>`;
  const currency = answers.currency || "USD";
  return `<div class="figures">${orderedMetricIds(answers).map((id) => {
    const kpi = preview.kpis.find((item) => item.id === id);
    if (!kpi) return "";
    const def = metricDef(answers, id);
    const draft = answers.pinDraft?.[id];
    const pinned = answers.pins?.[id];
    const shown = draft != null ? draft : editableNumber(pinned != null ? pinned : kpi.current, def.unit, currency);
    const invalid = draft != null && String(draft).trim() !== "" && parseLooseNumber(draft) == null;
    const symbol = def.unit === "currency" ? (SYMBOL[currency] || "") : "";
    const live = pinned != null ? "Entered" : "Suggested";
    return `<div class="figure">
      <span class="figure-copy">
        <span class="choice-label">${esc(def.name)}</span>
        <span class="choice-hint">${esc(def.hint)}</span>
      </span>
      <span class="figure-control">
        ${symbol ? `<span class="affix">${esc(symbol)}</span>` : ""}
        <input data-pin="${esc(id)}" inputmode="decimal" autocomplete="off" value="${esc(shown)}" aria-invalid="${invalid ? "true" : "false"}" aria-label="${esc(def.name)}">
      </span>
      <span class="figure-meta">
        <span class="tag">${live}</span>
        <span>Displays as ${esc(formatValue(pinned != null ? pinned : kpi.current, def.unit, preview.formatOpts))}. Comparison ${esc(kpi.baselineFormatted)} ${esc(comparisonPhrase(answers.period, answers.comparison))}.</span>
        ${pinned != null ? `<button type="button" class="texty" data-action="revert-pin" data-value="${esc(id)}">Use suggestion</button>` : ""}
      </span>
      <span class="figure-error" ${invalid ? "" : "hidden"}>Enter a number, such as 2400000 or 2.4M.</span>
    </div>`;
  }).join("")}</div>`;
}

function sectionStep(answers, sections) {
  const purpose = purposeOf(answers);
  const suggested = new Set(suggest("sections", answers) || []);
  const available = sections.filter((item) => sectionAvailable(item.id, purpose));
  return grid(available.map((item) => choice({
    label: item.label,
    hint: item.hint,
    pressed: answers.sections.includes(item.id),
    suggested: suggested.has(item.id),
    action: "toggle",
    field: "sections",
    value: item.id,
  })), "cols-2");
}

function segment(list, field, answers) {
  const suggested = suggest(field, answers);
  return `<div class="segment" role="radiogroup" aria-label="${esc(field)}">${list.map((item) => `<button type="button" data-action="choose" data-field="${esc(field)}" data-value="${esc(item.id)}" aria-pressed="${answers[field] === item.id ? "true" : "false"}">${esc(item.label)}${item.id === suggested ? ' <span class="tag">Suggested</span>' : ""}${item.hint ? ` <span class="seg-hint">${esc(item.hint)}</span>` : ""}</button>`).join("")}</div>`;
}

function reviewStep(answers) {
  const built = buildModel(answers);
  const lines = built?.lines || [];
  const custom = answers.touched?.headline && answers.headlineIndex == null;
  const selectedIndex = custom ? -1 : (Number.isInteger(answers.headlineIndex) ? answers.headlineIndex : 0);
  const pinned = Object.keys(answers.pins || {}).filter((id) => answers.metrics.includes(id)).length;
  const period = answers.period ? periodMeta(answers.period).label : "—";
  const rows = [
    ["Purpose", purposeLine(answers), "purpose"],
    ["Audience", lookupLabel(answers.audience, "AUDIENCES"), "audience"],
    ["Name", answers.title || "—", "identity"],
    ["Owner", answers.organization.trim() || "Unnamed", "identity"],
    ["Period", period, "time"],
    ["Comparison", comparisonPhrase(answers.period, answers.comparison), "time"],
    ["Questions", answers.questions.map((id) => questionText(answers, id)).join(" · ") || "—", "questions"],
    ["Measures", orderedMetricIds(answers).map((id) => metricDef(answers, id)?.name).filter(Boolean).join(" · ") || "—", "metrics"],
    ["Headline figures", pinned ? `${pinned} entered, the rest suggested` : "All suggested", "figures"],
    ["Layout", lookupLabel(answers.layout, "LAYOUTS"), "composition"],
    ["Sections", answers.sections.length ? answers.sections.map((id) => lookupLabel(id, "SECTIONS")).join(" · ") : "Measures only", "composition"],
    ["Look", [lookupLabel(answers.theme, "THEMES"), lookupLabel(answers.density, "DENSITIES"), lookupLabel(answers.chart, "CHARTS"), lookupLabel(answers.width, "WIDTHS")].join(" · "), "format"],
    ["Number style", `${answers.currency || "USD"} · ${lookupLabel(answers.notation, "NOTATIONS")}`, "format"],
  ];
  const customLine = custom ? answers.headline : "";
  return `<div class="brief">
    ${rows.map(([label, value, stepId]) => `<div class="brief-row">
      <div>
        <span class="brief-k">${esc(label)}</span>
        <span class="brief-v">${esc(value)}</span>
      </div>
      <button type="button" data-action="goto" data-step="${stepIndexOf(stepId)}">Change</button>
    </div>`).join("")}
  </div>
  ${group("Opening line", "Suggested from the brief. It sits under the title.", `
    <div class="choices stack-list">${lines.map((line, index) => `<button type="button" class="choice" data-action="headline" data-value="${index}" aria-pressed="${selectedIndex === index ? "true" : "false"}">
      <span class="choice-copy"><span class="choice-top"><span class="choice-label">${esc(line)}</span>${index === 0 ? '<span class="tag">Suggested</span>' : ""}</span></span>
    </button>`).join("")}</div>
    <label class="field">
      <span>Or write the opening line</span>
      <input data-field="headline" value="${esc(customLine)}" maxlength="220" placeholder="${esc(lines[0] || "Write an opening line")}">
    </label>
  `)}`;
}

function lookupLabel(id, key) {
  const list = lookupBundle()[key] || [];
  return list.find((item) => item.id === id)?.label || "—";
}

function stepIndexOf(id) {
  return lookupBundle().STEPS.findIndex((step) => step.id === id);
}
