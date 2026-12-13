import { PURPOSES } from "./catalog.js";
import { parseLooseNumber } from "./format.js";
import { buildModel } from "./generate.js";
import { afterChange, createAnswers, isStepValid } from "./model.js";
import { periodMeta } from "./period.js";

const now = new Date(2026, 11, 13, 21, 25, 0);
let failed = 0;

function assert(condition, message) {
  if (!condition) {
    failed += 1;
    console.error("FAIL:", message);
  }
}

assert(parseLooseNumber("2.4M") === 2400000, "2.4M");
assert(parseLooseNumber("$2,480,000") === 2480000, "currency commas");
assert(parseLooseNumber("") === null, "empty");
assert(parseLooseNumber("nope") === null, "junk");
assert(Math.abs(parseLooseNumber("18.5") - 18.5) < 1e-9, "decimal");

const week = periodMeta("week", now);
assert(week.buckets.length === 7, "week length");
assert(week.buckets[0].label.startsWith("Mon"), `week starts ${week.buckets[0].label}`);
assert(week.buckets[6].label.startsWith("Sun"), `week ends ${week.buckets[6].label}`);
assert(periodMeta("month", now).label.includes("December"), "month label");

const blank = createAnswers();
assert(!isStepValid(blank, "purpose"), "purpose required");

for (const purpose of PURPOSES) {
  const answers = createAnswers();
  answers.purpose = purpose.id;
  afterChange(answers, "purpose");
  assert(isStepValid(answers, "purpose"), `${purpose.id} purpose`);
  assert(answers.metrics.length >= 3, `${purpose.id} metrics`);
  const model = buildModel(answers, { now });
  assert(model, `${purpose.id} model`);
  assert(model.kpis.length >= 3, `${purpose.id} kpi count`);
  assert(model.lines.length === 3, `${purpose.id} lines`);
  assert(model.lines.every((line) => line.length > 8), `${purpose.id} line text`);
  assert(model.kpis.some((kpi) => kpi.tone === "down"), `${purpose.id} has a watch item`);
  for (const kpi of model.kpis) {
    assert(kpi.series.length === model.labels.length, `${purpose.id} ${kpi.id} series`);
    assert(kpi.series.every(Number.isFinite), `${purpose.id} ${kpi.id} finite`);
    assert(Number.isFinite(kpi.current) && Number.isFinite(kpi.baseline), `${purpose.id} ${kpi.id} totals`);
    if (kpi.agg === "sum") {
      const sum = kpi.series.reduce((total, value) => total + value, 0);
      assert(Math.abs(sum - kpi.current) / Math.max(kpi.current, 1) < 0.001, `${purpose.id} ${kpi.id} sums`);
    } else {
      const last = kpi.series[kpi.series.length - 1];
      assert(Math.abs(last - kpi.current) / Math.max(Math.abs(kpi.current), 1) < 0.001, `${purpose.id} ${kpi.id} last`);
    }
  }
  for (const breakdown of model.breakdowns) {
    const share = breakdown.items.reduce((total, item) => total + item.share, 0);
    assert(Math.abs(share - 1) < 0.001, `${purpose.id} ${breakdown.id} shares`);
  }
  if (model.funnel) {
    for (let i = 1; i < model.funnel.length; i++) {
      assert(model.funnel[i].value < model.funnel[i - 1].value, `${purpose.id} funnel shrinks`);
    }
  }
}

const pinned = createAnswers();
pinned.purpose = "executive";
afterChange(pinned, "purpose");
const before = buildModel(pinned, { now });
pinned.pins = { revenue: 5000000 };
pinned.touched.pins = true;
const after = buildModel(pinned, { now });
assert(after.kpis[0].current === 5000000, "pin replaces revenue");
assert(before.kpis[0].current !== after.kpis[0].current, "pin changes the headline");
assert(before.kpis[1].baseline === after.kpis[1].baseline, "pin leaves other baselines");

pinned.currency = "EUR";
pinned.touched.currency = true;
const eur = buildModel(pinned, { now });
assert(eur.kpis[0].current === after.kpis[0].current, "currency keeps canonical value");
assert(eur.kpis[0].formatted !== after.kpis[0].formatted, "currency changes the label");
assert(eur.kpis[0].formatted.includes("€"), `euro symbol ${eur.kpis[0].formatted}`);

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("ok");
