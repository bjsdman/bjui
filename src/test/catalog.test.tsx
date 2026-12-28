/** SegmentedControl, FilterList, Swatch, ListingRow, PriceRange and IconButton (filament-tracker#80). */
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterList, IconButton, ListingRow, PriceRange, SegmentedControl, Swatch, type FilterOption } from '../index';
import { colors } from '../tailwind/tokens/colors';

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe('SegmentedControl', () => {
  it('says which option is on, and works by keyboard', async () => {
    const pick = vi.fn();
    render(<SegmentedControl label="Pack size" options={[{ value: 'all', label: 'All' }, { value: 'pack', label: 'Packs' }]} value="all" onChange={pick} />);
    const group = screen.getByRole('group', { name: 'Pack size' });
    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(pick).toHaveBeenCalledWith('pack');
  });
});

describe('FilterList', () => {
  const brands: FilterOption[] = Array.from({ length: 12 }, (_, i) => ({ value: `b${i}`, label: `Brand ${i}`, count: 1200 - i }));
  function Harness({ options = brands, first = [] as string[] }) {
    const [on, setOn] = useState(first);
    return <FilterList legend="Brand" options={options} selected={on} onToggle={(v) => setOn((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))} limit={3} />;
  }

  it('is a named group whose options show a count and toggle', async () => {
    render(<Harness />);
    const group = screen.getByRole('group', { name: 'Brand' });
    const b = within(group).getByRole('button', { name: 'Brand 0 1,200' });
    await userEvent.click(b);
    expect(b).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(b);
    expect(b).toHaveAttribute('aria-pressed', 'false');
  });

  it('shortens a long list but never hides a choice that is on', () => {
    render(<Harness first={['b9']} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('button', { name: /Brand 9/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens to the whole list with a search, and says when nothing matches', async () => {
    render(<Harness />);
    expect(screen.queryByRole('searchbox')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show all 12' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search brand' }), '11');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('No match for "11zzz".')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('gives a second button per row its own name', async () => {
    const hide = vi.fn();
    render(<FilterList legend="Stores" options={brands.slice(0, 2)} selected={[]} onToggle={() => {}} action={{ text: 'Hide', label: (o) => `Hide ${o.label}`, onClick: hide }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Hide Brand 1' }));
    expect(hide).toHaveBeenCalledWith(brands[1]);
  });
});

describe('ListingRow and PriceRange', () => {
  const range = { verdict: 'Fair price', tone: 'fair' as const, low: 8, typical: 16, lowLabel: 'low $8.00', typicalLabel: 'typical $16.00' };

  it('shows everything as text', () => {
    render(
      <ListingRow swatch={{ background: 'black', label: 'Black' }} title={<a href="#x">Some PETG</a>} meta="Black, 4-pack, Amazon" note="Minimum order 4"
        range={<PriceRange {...range} value={10} />} price="$10.00" unit="/kg" total="$40.00 for 4 kg" actions={<IconButton label="Hide Some PETG">x</IconButton>} />,
    );
    const row = screen.getByRole('article');
    for (const t of ['Black, 4-pack, Amazon', 'Minimum order 4', 'Fair price', 'low $8.00', 'typical $16.00', '$40.00 for 4 kg']) expect(row).toHaveTextContent(t);
    expect(within(row).getByRole('img', { name: 'Black' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Hide Some PETG' })).toBeInTheDocument();
  });

  it.each([[8, '3%'], [12, '50%'], [40, '97%'], [2, '3%']])('puts a price of %d at %s', (value, left) => {
    const { container } = render(<PriceRange {...range} value={value} />);
    expect(container.querySelector('[style]')).toHaveStyle({ left });
  });

  it('copes with a low that equals the typical price', () => {
    const { container } = render(<PriceRange {...range} low={10} typical={10} value={10} />);
    expect(container.querySelector('[style]')).toHaveStyle({ left: '3%' });
  });

  it('uses text colors that can be read on both page surfaces', () => {
    const inks = [colors.success[400], colors.primary[200], colors.warning[400], colors.neutral[400], colors.accent[300]];
    for (const ink of inks) for (const surface of [colors.primary[950], colors.primary[900]]) expect(ratio(ink, surface)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colors.neutral[100], colors.accent[700])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Swatch and IconButton', () => {
  it('a swatch without a label is decoration', () => {
    render(<Swatch background="red" />);
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('an icon button is a toggle only when told so', () => {
    render(<><IconButton label="Plain">i</IconButton><IconButton label="Watch" pressed={false}>i</IconButton></>);
    expect(screen.getByRole('button', { name: 'Plain' })).not.toHaveAttribute('aria-pressed');
    expect(screen.getByRole('button', { name: 'Watch' })).toHaveAttribute('aria-pressed', 'false');
  });
});
