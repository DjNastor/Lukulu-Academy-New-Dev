import { useState } from 'react';
import { Sliders } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function StudioImage({ src, alt, className = '' }: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#17171A] via-[#1C1A16] to-[#0E0E10] flex flex-col items-center justify-center p-6 text-center border border-[#27272C] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sliders className="w-8 h-8 text-[#D4A14A]/70 mb-2" strokeWidth={1.5} />
        <p className="text-xs text-[#A1A1AA] max-w-[200px]">{alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
