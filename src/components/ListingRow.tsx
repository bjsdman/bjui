/**
 * ListingRow — one item for sale: sample, name, verdict with its price range, price and actions.
 * PriceRange — where a price sits between the lowest and the typical one.
 * Neither knows what is being sold; the caller supplies every word.
 */
import React from 'react';
import { Swatch, type SwatchProps } from './Swatch';

/** Readable as text on primary-950 and primary-900 (4.5:1 or more; asserted in the tests). */
export type PriceTone = 'good' | 'fair' | 'wait' | 'neutral';

const TEXT: Record<PriceTone, string> = { good: 'text-success-400', fair: 'text-primary-200', wait: 'text-warning-400', neutral: 'text-neutral-400' };
const FILL: Record<PriceTone, string> = { good: 'bg-success-400', fair: 'bg-primary-200', wait: 'bg-warning-400', neutral: 'bg-neutral-400' };

export interface PriceRangeProps {
  /** The conclusion in words, so color is never the only signal. */
  verdict: string;
  tone: PriceTone;
  value: number;
  low: number;
  typical: number;
  lowLabel: string;
  typicalLabel: string;
}

export function PriceRange({ verdict, tone, value, low, typical, lowLabel, typicalLabel }: PriceRangeProps) {
  const span = typical - low;
  const at = span > 0 ? Math.max(3, Math.min(97, ((value - low) / span) * 100)) : value <= low ? 3 : 97;
  return (
    <div>
      <div className={`text-sm font-medium ${TEXT[tone]}`}>{verdict}</div>
      <div aria-hidden="true" className="relative mb-1.5 mt-2 h-1.5 rounded-full bg-primary-600">
        <span className={`absolute -top-1 -ml-[7px] h-3.5 w-3.5 rounded-full ${FILL[tone]}`} style={{ left: `${at}%` }} />
      </div>
      <div className="flex justify-between gap-2 text-[13px] text-neutral-400">
        <span>{lowLabel}</span>
        <span>{typicalLabel}</span>
      </div>
    </div>
  );
}

export interface ListingRowProps {
  swatch: SwatchProps;
  /** The name, usually a link. */
  title: React.ReactNode;
  meta: React.ReactNode;
  /** Something to know before buying, such as a minimum order. */
  note?: React.ReactNode;
  range?: React.ReactNode;
  price: string;
  unit?: string;
  total?: React.ReactNode;
  actions?: React.ReactNode;
}

export function ListingRow({ swatch, title, meta, note, range, price, unit, total, actions }: ListingRowProps) {
  return (
    <article className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-primary-700 py-3.5 sm:gap-x-5">
      <Swatch {...swatch} />
      <div className="min-w-0 flex-[3_1_150px] sm:flex-[3_1_230px]">
        <div className="text-base font-medium text-neutral-100 [overflow-wrap:anywhere]">{title}</div>
        <div className="text-sm text-neutral-400">{meta}</div>
        {note && <div className="text-sm text-warning-400">{note}</div>}
      </div>
      <div className="order-1 min-w-24 flex-none text-right sm:order-2 sm:min-w-32">
        <div className="text-[22px] font-semibold leading-tight tabular-nums text-neutral-100">
          {price}
          {unit && <span className="text-sm font-normal text-neutral-400">{unit}</span>}
        </div>
        {total && <div className="whitespace-nowrap text-[13px] tabular-nums text-neutral-400 sm:text-sm">{total}</div>}
      </div>
      {range && <div className="order-2 min-w-[150px] flex-[1_1_170px] sm:order-1">{range}</div>}
      {actions && <div className="order-3 flex flex-none gap-1.5">{actions}</div>}
    </article>
  );
}
