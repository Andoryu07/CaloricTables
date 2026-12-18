import { Box, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { formatNumber } from "../logic/format";
import { texts } from "../translations/cs";

export interface ChartPoint {
  key: string;
  /** Short text under the axis. */
  label: string;
  /** Full text in the tooltip and the table. */
  title: string;
  value: number | null;
}

const chartHeight = 190;
const margin = { top: 22, right: 8, bottom: 24, left: 40 };
const secondaryText = "var(--mui-palette-text-secondary)";
const gridColor = "var(--mui-palette-divider)";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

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

interface ChartFrameProps {
  points: ChartPoint[];
  format: (value: number) => string;
  valueName: string;
  selected: number | null;
  children: ReactNode;
}

function ChartFrame({ points, format, valueName, selected, children }: ChartFrameProps) {
  const [isTableShown, setIsTableShown] = useState(false);
  const point = selected === null ? null : points[selected];
  return (
    <>
      <Typography variant="body2" sx={{ minHeight: 22 }} aria-live="polite">
        {point && (
          <>
            <Box component="span" sx={{ color: "text.secondary" }}>
              {point.title}:{" "}
            </Box>
            <strong>{point.value === null ? texts.statistics.noValue : format(point.value)}</strong>
          </>
        )}
      </Typography>
      {children}
      <Button size="small" onClick={() => setIsTableShown(!isTableShown)} aria-expanded={isTableShown}>
        {isTableShown ? texts.statistics.hideTable : texts.statistics.table}
      </Button>
      {isTableShown && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{texts.statistics.day}</TableCell>
              <TableCell align="right">{valueName}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {points
              .filter((item) => item.value !== null)
              .map((item) => (
                <TableRow key={item.key}>
                  <TableCell>{item.title}</TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {format(item.value!)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}

function Axis({ ticks, y, width }: { ticks: number[]; y: (value: number) => number; width: number }) {
  return ticks.map((tick) => (
    <g key={tick}>
      <line x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} stroke={gridColor} />
      <text
        x={margin.left - 6}
        y={y(tick) + 4}
        textAnchor="end"
        fontSize={11}
        fill={secondaryText}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {formatNumber(tick, 1)}
      </text>
    </g>
  ));
}

function indexAt(event: PointerEvent<SVGSVGElement>, count: number, width: number): number {
  const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
  const step = (width - margin.left - margin.right) / count;
  return Math.min(count - 1, Math.max(0, Math.floor((x - margin.left) / step)));
}

interface BarChartProps {
  points: ChartPoint[];
  color: string;
  goal: number;
  goalLabel: string;
  name: string;
  format: (value: number) => string;
}

export function BarChart({ points, color, goal, goalLabel, name, format }: BarChartProps) {
  const { ref, width } = useWidth();
  const [selected, setSelected] = useState<number | null>(null);
  const maximum = Math.max(goal * 1.1, ...points.map((point) => point.value ?? 0));
  const ticks = axisTicks(0, maximum);
  const top = ticks.at(-1)!;
  const plotHeight = chartHeight - margin.top - margin.bottom;
  const y = (value: number) => margin.top + plotHeight * (1 - value / top);
  const step = Math.max(0, width - margin.left - margin.right) / Math.max(points.length, 1);
  const barWidth = Math.max(2, Math.min(24, step - Math.max(2, step * 0.25)));
  const labelEvery = Math.ceil(points.length / 7);
  return (
    <ChartFrame points={points} format={format} valueName={name} selected={selected}>
      <div ref={ref} style={{ width: "100%", minHeight: chartHeight }}>
        {width > 0 && (
          <svg
            width={width}
            height={chartHeight}
            role="img"
            aria-label={`${name}, ${goalLabel}`}
            style={{ display: "block", touchAction: "pan-y" }}
            onPointerDown={(event) => setSelected(indexAt(event, points.length, width))}
            onPointerMove={(event) => setSelected(indexAt(event, points.length, width))}
            onPointerLeave={(event) => event.pointerType === "mouse" && setSelected(null)}
          >
            <Axis ticks={ticks} y={y} width={width} />
            {points.map((point, index) => {
              const x = margin.left + step * index + (step - barWidth) / 2;
              const height = y(0) - y(point.value ?? 0);
              const radius = Math.min(4, barWidth / 2, height);
              return (
                <g key={point.key}>
                  {height > 0.5 && (
                    <path
                      d={`M${x},${y(0)} v${-(height - radius)} q0,${-radius} ${radius},${-radius} h${
                        barWidth - 2 * radius
                      } q${radius},0 ${radius},${radius} v${height - radius} z`}
                      fill={color}
                      opacity={selected === null || selected === index ? 1 : 0.45}
                    />
                  )}
                  {(points.length - 1 - index) % labelEvery === 0 && (
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 7}
                      textAnchor="middle"
                      fontSize={11}
                      fill={secondaryText}
                    >
                      {point.label}
                    </text>
                  )}
                </g>
              );
            })}
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={y(goal)}
              y2={y(goal)}
              stroke={secondaryText}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text x={width - margin.right} y={12} textAnchor="end" fontSize={11} fill={secondaryText}>
              ┄ {goalLabel}
            </text>
          </svg>
        )}
      </div>
    </ChartFrame>
  );
}

interface LineChartProps {
  points: (ChartPoint & { position: number })[];
  color: string;
  name: string;
  target: { value: number; label: string } | null;
  format: (value: number) => string;
}

/** Positions are 0 to 1 across the period, so uneven gaps between measurements stay visible. */
export function LineChart({ points, color, name, target, format }: LineChartProps) {
  const { ref, width } = useWidth();
  const [selected, setSelected] = useState<number | null>(null);
  const values = points.map((point) => point.value ?? 0);
  const all = target ? [...values, target.value] : values;
  const lowest = Math.min(...all);
  const highest = Math.max(...all);
  const padding = Math.max(0.5, (highest - lowest) * 0.1);
  const ticks = axisTicks(lowest - padding, highest + padding);
  const bottom = ticks[0];
  const top = ticks.at(-1)!;
  const plotHeight = chartHeight - margin.top - margin.bottom;
  const y = (value: number) => margin.top + plotHeight * (1 - (value - bottom) / (top - bottom));
  const x = (position: number) => margin.left + 8 + position * Math.max(0, width - margin.left - margin.right - 16);
  const line = points.map((point, index) => `${x(point.position)},${y(values[index])}`).join(" ");
  const last = points.length - 1;

  function select(event: PointerEvent<SVGSVGElement>) {
    const pointerX = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = points.map((point) => Math.abs(x(point.position) - pointerX));
    setSelected(distances.indexOf(Math.min(...distances)));
  }

  return (
    <ChartFrame points={points} format={format} valueName={name} selected={selected}>
      <div ref={ref} style={{ width: "100%", minHeight: chartHeight }}>
        {width > 0 && (
          <svg
            width={width}
            height={chartHeight}
            role="img"
            aria-label={name}
            style={{ display: "block", touchAction: "pan-y" }}
            onPointerDown={select}
            onPointerMove={select}
            onPointerLeave={(event) => event.pointerType === "mouse" && setSelected(null)}
          >
            <Axis ticks={ticks} y={y} width={width} />
            {target && (
              <>
                <line
                  x1={margin.left}
                  x2={width - margin.right}
                  y1={y(target.value)}
                  y2={y(target.value)}
                  stroke={secondaryText}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                />
                <text x={width - margin.right} y={12} textAnchor="end" fontSize={11} fill={secondaryText}>
                  ┄ {target.label}
                </text>
              </>
            )}
            <polyline
              points={line}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map(
              (point, index) =>
                (index === last || index === selected || points.length <= 10) && (
                  <circle
                    key={point.key}
                    cx={x(point.position)}
                    cy={y(values[index])}
                    r={index === selected ? 6 : 4}
                    fill={color}
                    stroke="var(--mui-palette-background-paper)"
                    strokeWidth={2}
                  />
                ),
            )}
            {[0, last]
              .filter((index, position, list) => list.indexOf(index) === position)
              .map((index) => (
                <text
                  key={index}
                  x={x(points[index].position)}
                  y={chartHeight - 7}
                  textAnchor={points[index].position > 0.85 ? "end" : "start"}
                  fontSize={11}
                  fill={secondaryText}
                >
                  {points[index].label}
                </text>
              ))}
          </svg>
        )}
      </div>
    </ChartFrame>
  );
}

export interface Segment {
  name: string;
  value: number;
  color: string;
  detail: string;
}

export function SegmentedBar({ segments, label }: { segments: Segment[]; label: string }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  if (total <= 0) {
    return null;
  }
  return (
    <>
      <Stack
        direction="row"
        sx={{ height: 28, gap: "2px" }}
        role="img"
        aria-label={`${label}: ${segments
          .map((segment) => `${segment.name} ${Math.round((segment.value / total) * 100)} %`)
          .join(", ")}`}
      >
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment) => {
            const share = segment.value / total;
            return (
              <Box
                key={segment.name}
                sx={{
                  width: `${share * 100}%`,
                  bgcolor: segment.color,
                  borderRadius: "4px",
                  color: "common.white",
                  fontSize: 13,
                  fontWeight: 700,
                  lineHeight: "28px",
                  px: share > 0.14 ? 1 : 0,
                  overflow: "hidden",
                }}
              >
                {share > 0.14 && `${Math.round(share * 100)} %`}
              </Box>
            );
          })}
      </Stack>
      <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", columnGap: 2, rowGap: 0.5, mt: 1.5 }}>
        {segments.map((segment) => (
          <Stack key={segment.name} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: segment.color }} />
            <Typography variant="body2">
              {segment.name}{" "}
              <Box component="span" sx={{ color: "text.secondary" }}>
                {segment.detail}
              </Box>
            </Typography>
          </Stack>
        ))}
      </Stack>
    </>
  );
}
