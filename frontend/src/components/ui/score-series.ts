export type ChartPoint = {
  scoreDate: string;
  environmental: number | null;
  health: number | null;
  social: number | null;
};

export type PlotDot = { x: number; y: number };

const WIDTH = 640;
const HEIGHT = 180;
const PAD = { left: 36, right: 12, top: 16, bottom: 28 };

export function shortDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) {
    return iso;
  }
  return `${match[3]}/${match[2]}`;
}

function yOf(value: number): number {
  const clamped = Math.min(100, Math.max(0, value));
  const inner = HEIGHT - PAD.top - PAD.bottom;
  return PAD.top + (1 - clamped / 100) * inner;
}

function xOf(index: number, count: number): number {
  const inner = WIDTH - PAD.left - PAD.right;
  if (count <= 1) {
    return PAD.left + inner / 2;
  }
  return PAD.left + (index / (count - 1)) * inner;
}

/** One SVG path, broken where a day has no number, plus a dot for every plotted day. */
export function plotValues(values: (number | null)[]): { path: string | null; dots: PlotDot[] } {
  const dots: PlotDot[] = [];
  const commands: string[] = [];
  let drawing = false;
  values.forEach((value, index) => {
    if (value == null || Number.isNaN(value)) {
      drawing = false;
      return;
    }
    const x = xOf(index, values.length);
    const y = yOf(value);
    dots.push({ x, y });
    commands.push(`${drawing ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`);
    drawing = true;
  });
  return { path: commands.length > 0 ? commands.join(" ") : null, dots };
}

export function hasAnyValue(points: ChartPoint[]): boolean {
  return points.some((point) => point.environmental != null || point.health != null || point.social != null);
}

export const chartFrame = { width: WIDTH, height: HEIGHT, pad: PAD };
