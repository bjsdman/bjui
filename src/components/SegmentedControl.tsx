/** SegmentedControl — pick one of a few options that all stay visible. Buttons with aria-pressed, so Tab reaches each. */
'use client';

import { FOCUS } from './focus';

export interface SegmentedOption<V extends string> {
  value: V;
  label: string;
}

export interface SegmentedControlProps<V extends string> {
  /** Names the group for assistive technology. */
  label: string;
  options: readonly SegmentedOption<V>[];
  value: V;
  onChange: (value: V) => void;
}

export function SegmentedControl<V extends string>({ label, options, value, onChange }: SegmentedControlProps<V>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-primary-600 bg-primary-900 p-[3px]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={[
              'min-h-10 cursor-pointer rounded px-3.5 text-[15px] text-neutral-100 transition-colors',
              on ? 'bg-accent-700' : 'bg-transparent hover:bg-primary-700',
              FOCUS,
            ].join(' ')}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
