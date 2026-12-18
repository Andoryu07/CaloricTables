/** Round axis steps: 1, 2, 2.5 or 5 times a power of ten. */
export function axisTicks(minimum: number, maximum: number, count = 4): number[] {
  const span = Math.max(maximum - minimum, 1e-6);
  const rough = span / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= rough) ?? 10) * power;
  const ticks: number[] = [];
  for (let tick = Math.floor(minimum / step) * step; tick < maximum + step * 0.999; tick += step) {
    ticks.push(Number(tick.toFixed(6)));
  }
  return ticks;
}
