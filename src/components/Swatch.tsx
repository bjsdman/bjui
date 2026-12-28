/** Swatch — a color sample drawn as a spool seen from the side. `background` is any CSS background. */

export interface SwatchProps {
  background: string;
  /** Color name for assistive technology. Leave out when the name is in the text beside it. */
  label?: string;
  size?: 'md' | 'lg';
}

export function Swatch({ background, label, size = 'md' }: SwatchProps) {
  return (
    <span
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className={[
        'relative inline-block flex-none rounded-full ring-1 ring-primary-300',
        size === 'lg' ? 'h-[72px] w-[72px]' : 'h-10 w-10 sm:h-11 sm:w-11',
      ].join(' ')}
      style={{ background }}
    >
      <span className="absolute inset-[34%] rounded-full bg-primary-950 ring-1 ring-primary-300" />
    </span>
  );
}
