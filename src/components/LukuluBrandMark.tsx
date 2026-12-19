import { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { ACADEMY_IMAGES } from '../data/curriculum';

interface LukuluBrandMarkProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  labelClassName?: string;
}

const FRAME_SIZES = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-9 h-9 rounded-lg',
  lg: 'w-12 h-12 rounded-xl',
} as const;

export function LukuluBrandMark({
  label = 'LUKULU ACADEMY',
  size = 'sm',
  showWordmark = true,
  labelClassName = 'text-base text-[#1A1917]',
}: LukuluBrandMarkProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`${FRAME_SIZES[size]} bg-[#141311] border border-[#2C2A25] p-0.5 inline-flex items-center justify-center overflow-hidden shrink-0 shadow-xs`}
      >
        {failed ? (
          <Disc3 className="w-4 h-4 text-[#C9964B]" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <img
            src={ACADEMY_IMAGES.lukuluLogo}
            alt="Lukulu Recordings official emblem"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-contain"
          />
        )}
      </span>
      {showWordmark && (
        <span className={`font-display font-semibold tracking-wide whitespace-nowrap ${labelClassName}`}>
          {label}
        </span>
      )}
    </span>
  );
}
