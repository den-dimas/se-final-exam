const WIDTH = 720;
const HEIGHT = 220;
const PLOT = { top: 20, bottom: 24 };
const BAR_WIDTH = 24;
const CORNER = 4;

/** Returns an SVG path for a bar with rounded top corners that stands on the baseline. */
function barPath(x, y, width, base) {
  const r = Math.min(CORNER, base - y);
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${base}Z`;
}

/** Places one bar for each point. Labels only the highest and the newest bar. */
function buildBarChart(points) {
  const base = HEIGHT - PLOT.bottom;
  const max = Math.max(...points.map((p) => p.value));
  const slot = WIDTH / points.length;
  const maxIdx = points.findIndex((p) => p.value === max);
  const bars = points.map((point, idx) => {
    const height = max === 0 ? 0 : (point.value / max) * (base - PLOT.top);
    const center = Math.round(slot * idx + slot / 2);
    const top = Math.round(base - height);
    return {
      ...point,
      center,
      top,
      path: barPath(center - BAR_WIDTH / 2, top, BAR_WIDTH, base),
      isLabeled: idx === maxIdx || idx === points.length - 1,
    };
  });
  return { width: WIDTH, height: HEIGHT, base, bars };
}

module.exports = { buildBarChart };
