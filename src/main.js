import { buildModel } from "./generate.js";
import { toCanonical, parseLooseNumber } from "./format.js";
import {
  acceptSuggestions,
  afterChange,
  createAnswers,
  fillGaps,
  isStepValid,
  metricDef,
  normalizeAnswers,
  purposeOf,
  stepIndex,
} from "./model.js";
import { STEPS } from "./catalog.js";
import { suggestModel } from "./generate.js";
import { renderDashboard } from "./view-dashboard.js";
import { renderInquiry } from "./view-inquiry.js";

const KEY = "northline.brief.v1";

const state = {
  view: "inquiry",
  step: 0,
  present: false,
  answers: createAnswers(),
  ui: { trendId: "", breakdownId: "" },
};

const app = document.querySelector("#app");
let renderKey = "";

function save() {
  localStorage.setItem(KEY, JSON.stringify({
    view: state.view,
    step: state.step,
    present: state.present,
    answers: state.answers,
  }));
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw) return;
    state.answers = normalizeAnswers(raw.answers);
    state.step = Number.isInteger(raw.step) ? Math.min(raw.step, STEPS.length - 1) : 0;
    state.view = raw.view === "dashboard" ? "dashboard" : "inquiry";
    state.present = Boolean(raw.present);
    if (!state.answers.purpose) {
      state.view = "inquiry";
      state.step = 0;
      state.present = false;
    }
  } catch {
    state.answers = createAnswers();
  }
}

function render() {
  if (state.view === "dashboard") return renderDashboard(state);
  return renderInquiry(state);
}

function draw() {
  const key = `${state.view}:${state.step}:${state.present ? 1 : 0}`;
  const keepScroll = key === renderKey;
  const y = keepScroll ? window.scrollY : 0;
  app.innerHTML = render();
  document.body.dataset.view = state.view;
  if (state.view === "dashboard") {
    const model = buildModel(state.answers);
    document.title = model ? `${model.title} — Northline` : "Northline";
  } else {
    document.title = "Northline — Dashboard brief";
  }
  window.scrollTo(0, keepScroll ? y : 0);
  renderKey = key;
}

function goto(index) {
  if (index < 0 || index >= STEPS.length) return;
  if (index > 0 && !state.answers.purpose) return;
  commitDrafts();
  fillGaps(state.answers);
  state.view = "inquiry";
  state.present = false;
  state.step = index;
  if (STEPS[index].id === "review") syncHeadline();
  save();
  draw();
}

function syncHeadline() {
  if (state.answers.touched?.headline) return;
  state.answers.headlineIndex = 0;
}

function commitPin(id) {
  if (!(id in (state.answers.pinDraft || {}))) return;
  const text = String(state.answers.pinDraft[id] ?? "").trim();
  if (!text) {
    delete state.answers.pins[id];
    delete state.answers.pinDraft[id];
    return;
  }
  const parsed = parseLooseNumber(text);
  if (parsed == null) return;
  const def = metricDef(state.answers, id);
  if (!def) return;
  const canonical = toCanonical(parsed, def.unit, state.answers.currency || "USD");
  const suggested = suggestModel(state.answers)?.kpis.find((kpi) => kpi.id === id);
  const base = suggested ? suggested.current : canonical;
  const close = Math.abs(canonical - base) <= Math.max(0.05, Math.abs(base) * 0.002);
  if (close) delete state.answers.pins[id];
  else state.answers.pins[id] = canonical;
  delete state.answers.pinDraft[id];
  state.answers.touched.pins = true;
}

function commitDrafts() {
  for (const id of Object.keys(state.answers.pinDraft || {})) commitPin(id);
}

function choose(field, value) {
  state.answers[field] = value;
  afterChange(state.answers, field);
  save();
  draw();
}

function toggle(field, value) {
  const selected = new Set(state.answers[field] || []);
  if (selected.has(value)) selected.delete(value);
  else selected.add(value);
  state.answers[field] = reorder(field, [...selected]);
  state.answers.touched[field] = true;
  if (field === "metrics" && !selected.has(value)) {
    delete state.answers.pins[value];
    delete state.answers.pinDraft[value];
  }
  save();
  draw();
}

function reorder(field, ids) {
  const purpose = purposeOf(state.answers);
  if (field === "metrics") {
    const catalog = (purpose?.kpis || []).map((item) => item.id).filter((id) => ids.includes(id));
    const custom = state.answers.customMetrics.map((item) => item.id).filter((id) => ids.includes(id));
    return [...catalog, ...custom];
  }
  if (field === "questions") {
    const catalog = (purpose?.questions || []).map((item) => item.id).filter((id) => ids.includes(id));
    const custom = state.answers.customQuestions.map((item) => item.id).filter((id) => ids.includes(id));
    return [...catalog, ...custom];
  }
  if (field === "sections") {
    const order = ["trend", "breakdown", "goals", "alerts", "funnel", "timeline", "table"];
    return order.filter((id) => ids.includes(id));
  }
  return ids;
}

function addCustom(kind, text) {
  const name = text.trim();
  if (!name) return;
  if (kind === "question") {
    const id = `c${Date.now().toString(36)}`;
    state.answers.customQuestions.push({ id, text: name });
    state.answers.questions.push(id);
    state.answers.touched.questions = true;
  } else {
    const id = `m${Date.now().toString(36)}`;
    state.answers.customMetrics.push({ id, name });
    state.answers.metrics.push(id);
    state.answers.touched.metrics = true;
  }
  save();
  draw();
}

function removeCustom(kind, id) {
  if (kind === "question") {
    state.answers.customQuestions = state.answers.customQuestions.filter((item) => item.id !== id);
    state.answers.questions = state.answers.questions.filter((item) => item !== id);
  } else {
    state.answers.customMetrics = state.answers.customMetrics.filter((item) => item.id !== id);
    state.answers.metrics = state.answers.metrics.filter((item) => item !== id);
    delete state.answers.pins[id];
    delete state.answers.pinDraft[id];
  }
  save();
  draw();
}

function next() {
  const step = STEPS[state.step];
  if (!step || !isStepValid(state.answers, step.id)) return;
  if (step.id === "figures") commitDrafts();
  for (const field of step.fields) state.answers.touched[field] = true;
  goto(state.step + 1);
}

function build() {
  if (!isStepValid(state.answers, "review")) return;
  commitDrafts();
  syncHeadline();
  state.view = "dashboard";
  state.present = false;
  save();
  draw();
}

function resetBrief() {
  if (!confirm("Start a new brief? The one saved in this browser will be cleared.")) return;
  state.answers = createAnswers();
  state.view = "inquiry";
  state.step = 0;
  state.present = false;
  state.ui = { trendId: "", breakdownId: "" };
  save();
  draw();
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const { action, field, value, step, kind } = button.dataset;
  if (action === "goto") goto(Number(step));
  if (action === "next") next();
  if (action === "back") {
    if (state.view === "dashboard") goto(stepIndex("review"));
    else goto(state.step - 1);
  }
  if (action === "choose") choose(field, value);
  if (action === "toggle") toggle(field, value);
  if (action === "fill") {
    state.answers[field] = value;
    state.answers.touched[field] = true;
    save();
    draw();
    const input = app.querySelector(`[data-field="${field}"]`);
    if (input) {
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
    }
  }
  if (action === "accept") {
    if (!state.answers.purpose) return;
    acceptSuggestions(state.answers);
    syncHeadline();
    goto(stepIndex("review"));
  }
  if (action === "build") build();
  if (action === "new-brief") resetBrief();
  if (action === "revise") goto(stepIndex("review"));
  if (action === "present") {
    state.present = true;
    save();
    draw();
  }
  if (action === "exit-present") {
    state.present = false;
    save();
    draw();
  }
  if (action === "print") window.print();
  if (action === "trend") {
    state.ui.trendId = value;
    draw();
  }
  if (action === "breakdown") {
    state.ui.breakdownId = value;
    draw();
  }
  if (action === "headline") {
    state.answers.headlineIndex = Number(value);
    state.answers.headline = "";
    state.answers.touched.headline = true;
    save();
    draw();
  }
  if (action === "revert-pin") {
    delete state.answers.pins[value];
    delete state.answers.pinDraft[value];
    save();
    draw();
  }
  if (action === "remove-custom") removeCustom(kind, value);
});

app.addEventListener("submit", (event) => {
  const form = event.target.closest("form");
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === "question") addCustom("question", form.elements.text.value);
  if (form.dataset.form === "metric") addCustom("metric", form.elements.name.value);
});

app.addEventListener("input", (event) => {
  const target = event.target;
  if (target.dataset.field) {
    state.answers[target.dataset.field] = target.value;
    state.answers.touched[target.dataset.field] = true;
    if (target.dataset.field === "headline") state.answers.headlineIndex = null;
    if (target.dataset.field === "title" || target.dataset.field === "organization") {
      const footer = app.querySelector(".footer .btn.primary");
      if (footer) footer.disabled = !isStepValid(state.answers, STEPS[state.step].id);
    }
    save();
  }
  if (target.dataset.pin) {
    state.answers.pinDraft[target.dataset.pin] = target.value;
    const invalid = target.value.trim() !== "" && parseLooseNumber(target.value) == null;
    target.setAttribute("aria-invalid", invalid ? "true" : "false");
    const error = target.closest(".figure")?.querySelector(".figure-error");
    if (error) error.hidden = !invalid;
    const footer = app.querySelector(".footer .btn.primary");
    if (footer) footer.disabled = !isStepValid(state.answers, "figures");
    save();
  }
});

app.addEventListener("focusout", (event) => {
  const target = event.target;
  if (target.dataset?.pin && target.dataset.pin in (state.answers.pinDraft || {})) {
    commitPin(target.dataset.pin);
    save();
    setTimeout(() => {
      const active = document.activeElement;
      if (active?.dataset?.pin) return;
      draw();
    }, 0);
  }
  if (target.dataset?.field === "headline") {
    setTimeout(() => draw(), 0);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.present) {
    state.present = false;
    save();
    draw();
  }
  if (event.key === "Enter" && event.target.tagName !== "INPUT" && event.target.tagName !== "TEXTAREA") {
    const primary = app.querySelector(".footer .btn.primary");
    if (primary && !primary.disabled) primary.click();
  }
});

load();
if (state.view === "inquiry") fillGaps(state.answers);
draw();
