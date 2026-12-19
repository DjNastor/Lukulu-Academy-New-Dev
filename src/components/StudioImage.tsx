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
        className={`bg-gradient-to-br from-[#F3EDE2] via-[#FAF7F2] to-[#EBE3D5] flex flex-col items-center justify-center p-6 text-center border border-[#E4DCD0] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sliders className="w-8 h-8 text-[#8E632D]/70 mb-2" strokeWidth={1.5} />
        <p className="text-xs text-[#57524A] max-w-[220px]">{alt}</p>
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
