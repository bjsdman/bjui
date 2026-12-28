/**
 * FilterList — one filter: a named list of options with counts, any number of which can be on.
 *
 *  - Long lists show the first `limit` options, a "Show all" button and, once open, a search box.
 *    Options that are on always show, so a choice is never out of sight.
 *  - An option with a `swatch` is drawn as a color circle next to its name.
 *  - `action` adds a second button per row, for example "Hide".
 */
'use client';

import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { FOCUS } from './focus';

export interface FilterOption {
  value: string;
  label: string;
  count: number;
  /** Any CSS background. */
  swatch?: string;
}

export interface FilterListProps {
  legend: string;
  options: readonly FilterOption[];
  selected: readonly string[];
  onToggle: (value: string) => void;
  limit?: number;
  /** Small text under the legend. */
  hint?: string;
  action?: { text: string; label: (option: FilterOption) => string; onClick: (option: FilterOption) => void };
}

export function FilterList({ legend, options, selected, onToggle, limit = 8, hint, action }: FilterListProps) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  const searchId = useId();
  const on = new Set(selected);
  const needle = find.trim().toLowerCase();
  const long = options.length > limit;
  const shown = options.filter((o, i) => on.has(o.value) || (open ? o.label.toLowerCase().includes(needle) : i < limit));

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-[15px] font-medium text-neutral-100">{legend}</legend>
      {hint && <p className="mb-2 text-sm text-neutral-400">{hint}</p>}
      {long && open && (
        <>
          <label htmlFor={searchId} className="sr-only">
            Search {legend.toLowerCase()}
          </label>
          <input
            id={searchId}
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={`Search ${legend.toLowerCase()}`}
            className={`mb-2 h-10 w-full rounded border border-primary-400 bg-primary-950 px-3 text-[15px] text-neutral-100 placeholder:text-neutral-400 ${FOCUS}`}
          />
        </>
      )}
      <ul className={`m-0 list-none p-0 ${open ? 'max-h-80 overflow-y-auto pr-1' : ''}`}>
        {shown.map((o) => {
          const active = on.has(o.value);
          return (
            <li key={o.value} className="mb-0.5 flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onToggle(o.value)}
                className={[
                  'flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded px-2.5 text-left text-[15px] text-neutral-100 transition-colors',
                  active ? 'bg-accent-700' : 'bg-transparent hover:bg-primary-700',
                  FOCUS,
                ].join(' ')}
              >
                {o.swatch && <span aria-hidden="true" className="h-5 w-5 flex-none rounded-full ring-1 ring-primary-300" style={{ background: o.swatch }} />}
                <span className="min-w-0 flex-1 truncate" title={o.label}>
                  {o.label}
                </span>
                {' '}
                {active && <Check size={16} aria-hidden="true" className="flex-none" />}
                <span className={`flex-none text-sm tabular-nums ${active ? 'text-neutral-100' : 'text-neutral-400'}`}>{o.count.toLocaleString('en-US')}</span>
              </button>
              {action && (
                <button
                  type="button"
                  aria-label={action.label(o)}
                  onClick={() => action.onClick(o)}
                  className={`min-h-9 flex-none cursor-pointer rounded border border-primary-400 px-2.5 text-sm text-neutral-300 hover:bg-primary-700 ${FOCUS}`}
                >
                  {action.text}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="text-sm text-neutral-400">{options.length ? `No match for "${find.trim()}".` : 'None in these results.'}</p>}
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setFind('');
          }}
          className={`min-h-10 cursor-pointer rounded px-2.5 text-[15px] text-accent-300 hover:text-accent-200 ${FOCUS}`}
        >
          {open ? 'Show fewer' : `Show all ${options.length}`}
        </button>
      )}
    </fieldset>
  );
}
