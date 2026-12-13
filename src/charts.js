import { esc, formatValue } from "./format.js";

function labelStep(count) {
  if (count <= 8) return 1;
  if (count <= 16) return 2;
  return Math.ceil(count / 7);
}

function chartFrame(values, extras) {
  const all = values.concat(extras).filter((value) => Number.isFinite(value));
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    min = 0;
    max = 1;
  }
  if (min === max) {
    min -= Math.abs(min) * 0.2 || 1;
    max += Math.abs(max) * 0.2 || 1;
  }
  const span = max - min || 1;
  return { min: min - span * 0.08, max: max + span * 0.14 };
}

export function trendChart(kpi, labels, { type, comparison, formatOpts }) {
  const w = 720;
  const h = 248;
  const pad = { l: 58, r: 16, t: 16, b: 32 };
  const values = kpi.series;
  const n = values.length;
  const ghost = comparison === "previous" || comparison === "yoy" ? kpi.baselineSeries : null;
  const targetLine = comparison === "target" || comparison === "forecast"
    ? (kpi.agg === "sum" ? kpi.target / n : kpi.target)
    : null;
  const { min, max } = chartFrame(values, [...(ghost || []), ...(targetLine == null ? [] : [targetLine])]);
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;
  const x = (i) => pad.l + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v) => pad.t + ((max - v) / (max - min || 1)) * innerH;
  const gid = `g-${String(kpi.id).replace(/[^a-z0-9_-]/gi, "")}`;
  const ticks = [max, (max + min) / 2, min];
  const grid = ticks.map((tick) => {
    const yy = y(tick);
    return `<line x1="${pad.l}" y1="${yy.toFixed(1)}" x2="${w - pad.r}" y2="${yy.toFixed(1)}" class="gridline"></line>
      <text x="${pad.l - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end" class="tick">${esc(formatValue(tick, kpi.unit, formatOpts))}</text>`;
  }).join("");

  const step = labelStep(n);
  const xlabel = labels.map((label, i) => {
    if (i % step !== 0 && i !== n - 1) return "";
    const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
    const xx = i === 0 ? pad.l : i === n - 1 ? w - pad.r : x(i);
    return `<text x="${xx.toFixed(1)}" y="${h - 8}" text-anchor="${anchor}" class="tick">${esc(label)}</text>`;
  }).join("");

  let series = "";
  if (type === "bar") {
    const gap = Math.min(10, innerW / n * 0.28);
    const bw = Math.max(2, innerW / n - gap);
    series = values.map((value, i) => {
      const xx = pad.l + i * (innerW / n) + gap / 2;
      const yy = y(value);
      const hh = Math.max(1, y(min) - yy);
      let ghostBar = "";
      if (ghost) {
        const gy = y(ghost[i]);
        const gh = Math.max(1, y(min) - gy);
        ghostBar = `<rect x="${xx.toFixed(1)}" y="${gy.toFixed(1)}" width="${bw.toFixed(1)}" height="${gh.toFixed(1)}" class="bar-ghost" rx="2"></rect>`;
      }
      return `${ghostBar}<rect x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" class="bar" rx="2"></rect>`;
    }).join("");
  } else {
    const coords = values.map((value, i) => [x(i), y(value)]);
    const line = coords.map((point, i) => `${i ? "L" : "M"}${point[0].toFixed(1)},${point[1].toFixed(1)}`).join(" ");
    if (ghost) {
      const ghostLine = ghost.map((value, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
      series += `<path d="${ghostLine}" class="ghost"></path>`;
    }
    if (type === "area") {
      const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${y(min).toFixed(1)} L${coords[0][0].toFixed(1)},${y(min).toFixed(1)} Z`;
      series += `<path d="${area}" fill="url(#${gid})" class="area"></path>`;
    }
    series += `<path d="${line}" class="line"></path>`;
    const last = coords[coords.length - 1];
    series += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.5" class="dot"></circle>`;
  }

  if (targetLine != null) {
    const yy = y(targetLine);
    series += `<line x1="${pad.l}" y1="${yy.toFixed(1)}" x2="${w - pad.r}" y2="${yy.toFixed(1)}" class="target"></line>`;
  }

  const caption = `${kpi.name}, ${labels[0]} to ${labels[labels.length - 1]}`;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(caption)}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28"></stop>
      <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>
    </linearGradient></defs>
    ${grid}${series}${xlabel}
  </svg>`;
}

export function sparkline(values, id) {
  const w = 92;
  const h = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i) => (values.length === 1 ? w / 2 : (i / (values.length - 1)) * (w - 4) + 2);
  const y = (v) => 4 + ((max - v) / span) * (h - 8);
  const line = values.map((value, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const last = values[values.length - 1];
  const gid = `s-${String(id).replace(/[^a-z0-9_-]/gi, "")}`;
  const area = `${line} L${x(values.length - 1).toFixed(1)},${h} L${x(0).toFixed(1)},${h} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" class="spark" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.25"></stop>
      <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>
    </linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"></path>
    <path d="${line}" class="spark-line"></path>
    <circle cx="${x(values.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="2.2" class="dot"></circle>
  </svg>`;
}
