/**
 * PriceChart — a price over time.
 *
 *  - Drawn as steps: a price holds until the next change. `value: null` ends the line (not for sale, or not seen).
 *  - `markers` are single prices from elsewhere, drawn as hollow diamonds so they never read as part of the line.
 *  - Pointer, touch and arrow keys all move the same readout. A table of the same numbers sits below it,
 *    so nothing depends on hovering or on seeing the picture.
 */
'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FOCUS } from './focus';

export interface PricePoint {
  /** Milliseconds since 1970. */
  at: number;
  value: number | null;
}

export interface PriceMarker {
  at: number;
  value: number;
  /** Where the price comes from. */
  note: string;
}

export interface PriceChartProps {
  /** What the picture shows, for assistive technology. */
  label: string;
  points: readonly PricePoint[];
  /** The last price holds until here. */
  until: number;
  markers?: readonly PriceMarker[];
  /** Names for the key, shown only when there are markers. */
  lineName?: string;
  markerName?: string;
  /** After a price, such as "/kg". */
  unit?: string;
  height?: number;
  timeZone?: string;
}

const PAD = { left: 48, right: 14, top: 16, bottom: 28 };
const DAY = 86_400_000;
const INITIAL_WIDTH = 720;

/** 3 to 6 round steps that cover lo to hi. */
export function priceTicks(lo: number, hi: number): number[] {
  const span = Math.max(hi - lo, hi * 0.04, 0.5);
  const mid = (hi + lo) / 2;
  const [a, b] = [Math.max(0, mid - span * 0.6), mid + span * 0.6];
  const raw = (b - a) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let i = Math.floor(a / step + 1e-9); i * step < b + step - 1e-9; i++) out.push(Number((i * step).toFixed(4)));
  return out;
}

export function PriceChart({ label, points, until, markers = [], lineName = 'Price', markerName = 'Reported', unit = '', height = 280, timeZone = 'UTC' }: PriceChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(INITIAL_WIDTH);
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const tableId = useId();

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(([e]) => e && setWidth(Math.max(240, Math.round(e.contentRect.width))));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  /** Everything the readout can stop at, oldest first. */
  const stops = useMemo(
    () =>
      [
        ...points.map((p) => ({ at: p.at, value: p.value, note: null as string | null })),
        ...markers.map((m) => ({ at: m.at, value: m.value as number | null, note: m.note as string | null })),
      ].sort((a, b) => a.at - b.at),
    [points, markers],
  );
  const values = stops.flatMap((s) => (s.value === null ? [] : [s.value]));
  if (!values.length) return <p className="text-neutral-400">No prices recorded yet.</p>;

  const start = stops[0]!.at;
  const end = Math.max(until, stops.at(-1)!.at, start + DAY);
  const ticks = priceTicks(Math.min(...values), Math.max(...values));
  const [bottom, top] = [ticks[0]!, ticks.at(-1)!];
  const x = (t: number) => PAD.left + ((t - start) / (end - start)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((top - v) / (top - bottom)) * (height - PAD.top - PAD.bottom);

  const money = (v: number) => `$${v.toFixed(2)}`;
  const tickText = (v: number) => (ticks.every(Number.isInteger) ? `$${v}` : money(v));
  const day = (t: number) => new Date(t).toLocaleDateString('en-US', { timeZone, month: 'short', day: 'numeric', year: 'numeric' });
  const long = end - start > 300 * DAY;
  const axisDay = (t: number) => new Date(t).toLocaleDateString('en-US', { timeZone, month: 'short', ...(long ? { year: 'numeric' } : { day: 'numeric' }) });
  const nDates = Math.min(width < 480 ? 3 : 5, Math.max(2, Math.floor((end - start) / DAY) + 1));
  const dates = Array.from({ length: nDates }, (_, i) => start + ((end - start) * i) / (nDates - 1));

  let path = '';
  points.forEach((p, i) => {
    if (p.value === null) return;
    const to = points[i + 1]?.at ?? Math.max(until, p.at);
    const joined = i > 0 && points[i - 1]!.value !== null;
    path += `${joined ? 'L' : 'M'}${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}L${x(to).toFixed(1)},${y(p.value).toFixed(1)}`;
  });

  const lowest = stops.reduce((a, b) => (b.value !== null && (a.value === null || b.value < a.value) ? b : a));
  const lowX = x(lowest.at);
  const lowRight = lowX < width - 130;

  const index = at === null ? null : Math.min(at, stops.length - 1);
  const now = index === null ? null : stops[index]!;
  const describe = (s: (typeof stops)[number]) => `${s.value === null ? 'Not for sale' : money(s.value) + unit}, ${day(s.at)}${s.note ? `, ${s.note}` : ''}`;
  const toPointer = (clientX: number, el: Element) => {
    const left = clientX - el.getBoundingClientRect().left;
    let best = 0;
    stops.forEach((s, i) => {
      if (Math.abs(x(s.at) - left) < Math.abs(x(stops[best]!.at) - left)) best = i;
    });
    setAt(best);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = stops.length - 1;
    const from = index ?? last;
    const to = { ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setAt(index === null && e.key !== 'Home' ? last : Math.max(0, Math.min(last, to)));
  };

  return (
    <figure className="m-0">
      {markers.length > 0 && (
        <figcaption className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-neutral-400">
          <span className="inline-flex items-center gap-2">
            <svg width="18" height="10" aria-hidden="true">
              <line x1="0" x2="18" y1="5" y2="5" className="stroke-accent-300" strokeWidth="2" />
            </svg>
            {lineName}
          </span>
          <span className="inline-flex items-center gap-2">
            <svg width="12" height="12" aria-hidden="true">
              <path d="M6 1L11 6L6 11L1 6Z" className="fill-primary-950 stroke-primary-200" strokeWidth="2" />
            </svg>
            {markerName}
          </span>
        </figcaption>
      )}
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={stops.length - 1}
        aria-valuenow={index ?? stops.length - 1}
        aria-valuetext={describe(now ?? stops.at(-1)!)}
        onKeyDown={onKeyDown}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setAt((a) => a ?? stops.length - 1)}
        onBlur={() => setAt(null)}
        onPointerMove={(e) => toPointer(e.clientX, e.currentTarget)}
        onPointerDown={(e) => toPointer(e.clientX, e.currentTarget)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
        className={`relative touch-pan-y rounded ${FOCUS}`}
      >
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block max-w-full">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-primary-700" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="13" className="fill-neutral-400 tabular-nums">
                {tickText(t)}
              </text>
            </g>
          ))}
          {dates.map((t, i) => (
            <text key={i} x={x(t)} y={height - 8} textAnchor={i === 0 ? 'start' : i === nDates - 1 ? 'end' : 'middle'} fontSize="13" className="fill-neutral-400">
              {axisDay(t)}
            </text>
          ))}
          {now && <line x1={x(now.at)} x2={x(now.at)} y1={PAD.top} y2={height - PAD.bottom} className="stroke-primary-300" />}
          <path d={path} fill="none" className="stroke-accent-300" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {markers.map((m, i) => (
            <path key={i} d={`M${x(m.at)} ${y(m.value) - 5}l5 5l-5 5l-5 -5Z`} className="fill-primary-950 stroke-primary-200" strokeWidth="2" />
          ))}
          {lowest.note === null ? (
            <circle data-lowest="line" cx={lowX} cy={y(lowest.value!)} r="5" strokeWidth="2" className="fill-success-400 stroke-primary-950" />
          ) : (
            <path data-lowest="marker" d={`M${lowX} ${y(lowest.value!) - 6}l6 6l-6 6l-6 -6Z`} strokeWidth="2" className="fill-success-400 stroke-primary-950" />
          )}
          <text x={lowRight ? lowX + 10 : lowX - 10} y={y(lowest.value!) + 16} textAnchor={lowRight ? 'start' : 'end'} fontSize="13" className="fill-neutral-100">
            Lowest, {money(lowest.value!)}
          </text>
          {now && now.value !== null && <circle cx={x(now.at)} cy={y(now.value)} r="5" strokeWidth="2" className="fill-neutral-100 stroke-primary-950" />}
        </svg>
        {now && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 w-44 rounded border border-primary-600 bg-primary-800 px-3 py-2 text-sm shadow-card"
            style={{ left: Math.max(0, Math.min(width - 176, x(now.at) < width / 2 ? x(now.at) + 12 : x(now.at) - 188)) }}
          >
            <div className="font-semibold tabular-nums text-neutral-100">{now.value === null ? 'Not for sale' : money(now.value) + unit}</div>
            <div className="text-neutral-400">{day(now.at)}</div>
            {now.note && <div className="text-neutral-400">{now.note}</div>}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-expanded={table}
        aria-controls={tableId}
        onClick={() => setTable(!table)}
        className={`mt-1 min-h-10 cursor-pointer rounded text-[15px] text-accent-300 hover:text-accent-200 ${FOCUS}`}
      >
        {table ? 'Hide table' : 'Show as table'}
      </button>
      <div id={tableId} hidden={!table} className="max-h-80 overflow-y-auto">
        {table && (
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr className="text-neutral-400">
                <th scope="col" className="py-2 pr-4 font-medium">From</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Price</th>
                {markers.length > 0 && <th scope="col" className="py-2 pl-4 font-medium">Source</th>}
              </tr>
            </thead>
            <tbody>
              {[...stops].reverse().map((s, i) => (
                <tr key={i} className="border-t border-primary-700">
                  <td className="py-2 pr-4">{day(s.at)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{s.value === null ? 'Not for sale' : money(s.value) + unit}</td>
                  {markers.length > 0 && <td className="py-2 pl-4 text-neutral-400">{s.note ?? lineName}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </figure>
  );
}
