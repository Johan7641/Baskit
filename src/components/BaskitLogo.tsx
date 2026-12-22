interface BaskitLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders the user-provided Baskit app mark cropped flush to its blue squircle
 * so it sits cleanly on both light and dark surfaces without white corners.
 */
export function BaskitLogo({ size = 'sm', className = '' }: BaskitLogoProps) {
  const dim =
    size === 'sm'
      ? 'w-7 h-7 rounded-[8px]'
      : size === 'lg'
        ? 'w-14 h-14 rounded-[16px]'
        : 'w-9 h-9 rounded-[11px]';

  return (
    <span
      className={`${dim} inline-flex items-center justify-center overflow-hidden shrink-0 ${className}`}
      aria-hidden="true"
    >
      <img
        src="/assets/aistudio/Gemini_Generated_Image_1b7591d1242f3cc8_998b36fd.png"
        alt="Baskit"
        className="w-full h-full object-cover scale-[1.24]"
      />
    </span>
  );
}
