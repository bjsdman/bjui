/** IconButton — a 44px square button that shows only an icon, so `label` is required. */
import React from 'react';
import { FOCUS } from './focus';

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> {
  label: string;
  children: React.ReactNode;
  /** Makes it a toggle (aria-pressed). */
  pressed?: boolean;
}

export function IconButton({ label, pressed, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={[
        'grid h-11 w-11 flex-none cursor-pointer place-items-center rounded border border-primary-600 transition-colors hover:bg-primary-700',
        pressed ? 'text-accent-300' : 'text-neutral-400 hover:text-neutral-100',
        FOCUS,
        className ?? '',
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
