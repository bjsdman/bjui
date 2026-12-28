import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PriceChart } from '../index';
import { priceTicks } from '../components/PriceChart';

const d = (s: string) => Date.parse(`${s}T12:00:00Z`);
const points = [{ at: d('2026-10-31'), value: 18.99 }, { at: d('2026-11-30'), value: 15.18 }, { at: d('2026-12-05'), value: null }, { at: d('2026-12-20'), value: 16 }];
const markers = [{ at: d('2026-11-10'), value: 14.5, note: 'Slickdeals' }];
const line = (c: HTMLElement) => c.querySelector('path[fill="none"]')!.getAttribute('d')!;

describe('PriceChart', () => {
  it('holds each price until the next, and breaks the line where it was not for sale', () => {
    const { container } = render(<PriceChart label="History" points={points} until={d('2026-12-27')} />);
    const p = line(container);
    expect(p.match(/M/g)).toHaveLength(2);
    // Every step is flat: both ends of each segment share a height.
    const ys = [...p.matchAll(/,([\d.]+)/g)].map((m) => m[1]);
    expect(ys).toHaveLength(6);
    for (let i = 0; i < 6; i += 2) expect(ys[i]).toBe(ys[i + 1]);
  });

  it('marks the lowest price, and keeps the shape of where it comes from', () => {
    const { container, rerender } = render(<PriceChart label="History" points={points} until={d('2026-12-27')} />);
    expect(screen.getByText('Lowest, $15.18')).toBeInTheDocument();
    expect(container.querySelector('circle[data-lowest]')).toBeInTheDocument();
    rerender(<PriceChart label="History" points={points} markers={markers} until={d('2026-12-27')} />);
    expect(screen.getByText('Lowest, $14.50')).toBeInTheDocument();
    expect(container.querySelector('path[data-lowest]')).toBeInTheDocument();
  });

  it('can be read by keyboard, one price at a time', async () => {
    render(<PriceChart label="History" points={points} markers={markers} until={d('2026-12-27')} unit="/kg" />);
    const chart = screen.getByRole('slider', { name: 'History' });
    chart.focus();
    await userEvent.keyboard('{Home}');
    expect(chart).toHaveAttribute('aria-valuetext', '$18.99/kg, Oct 31, 2026');
    await userEvent.keyboard('{ArrowRight}');
    expect(chart).toHaveAttribute('aria-valuetext', '$14.50/kg, Nov 10, 2026, Slickdeals');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(chart).toHaveAttribute('aria-valuetext', 'Not for sale, Dec 5, 2026');
    await userEvent.keyboard('{End}{ArrowRight}');
    expect(chart).toHaveAttribute('aria-valuetext', '$16.00/kg, Dec 20, 2026');
  });

  it('follows the pointer to the nearest price', () => {
    render(<PriceChart label="History" points={points} until={d('2026-12-27')} />);
    const chart = screen.getByRole('slider');
    fireEvent.pointerMove(chart, { clientX: 50 });
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringContaining('$18.99'));
    fireEvent.pointerMove(chart, { clientX: 700 });
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringContaining('$16.00'));
  });

  it('has the same numbers as a table, newest first', async () => {
    render(<PriceChart label="History" points={points} markers={markers} until={d('2026-12-27')} />);
    expect(screen.queryByRole('table')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show as table' }));
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1).map((r) => r.textContent);
    expect(rows).toEqual(['Dec 20, 2026$16.00Price', 'Dec 5, 2026Not for salePrice', 'Nov 30, 2026$15.18Price', 'Nov 10, 2026$14.50Slickdeals', 'Oct 31, 2026$18.99Price']);
  });

  it('explains the marks only when there are two kinds', () => {
    const { rerender } = render(<PriceChart label="H" points={points} until={d('2026-12-27')} lineName="Seen by us" markerName="Reported deals" />);
    expect(screen.queryByText('Reported deals')).toBeNull();
    rerender(<PriceChart label="H" points={points} markers={markers} until={d('2026-12-27')} lineName="Seen by us" markerName="Reported deals" />);
    expect(screen.getByText('Seen by us')).toBeInTheDocument();
    expect(screen.getByText('Reported deals')).toBeInTheDocument();
  });

  it('draws one price as a flat line, and says so when there is none', () => {
    const { container, rerender } = render(<PriceChart label="H" points={[{ at: d('2026-12-27'), value: 9.99 }]} until={d('2026-12-27')} />);
    expect(line(container)).not.toMatch(/NaN|Infinity/);
    rerender(<PriceChart label="H" points={[]} until={d('2026-12-27')} />);
    expect(screen.getByText('No prices recorded yet.')).toBeInTheDocument();
  });

  it.each([[15.18, 18.99], [9.99, 9.99], [0.5, 200], [5.01, 5.02], [7, 13]])('ticks from %d to %d are few, round and cover the prices', (lo, hi) => {
    const t = priceTicks(lo, hi);
    expect(t.length).toBeGreaterThanOrEqual(3);
    expect(t.length).toBeLessThanOrEqual(7);
    expect(t[0]).toBeLessThanOrEqual(lo);
    expect(t.at(-1)).toBeGreaterThanOrEqual(hi);
    expect(t[0]).toBeGreaterThanOrEqual(0);
  });
});
