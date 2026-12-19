import { useEffect, useState } from 'react';
import { useSiteData } from '../context/DataContext';
import { cn } from '../lib/utils';

interface LogoProps {
  className?: string;
  alt?: string;
}

export function Logo({ className, alt = 'FAZAD International Model School logo' }: LogoProps) {
  const { content } = useSiteData();
  const preferred = content.school.logoUrl || '/logo.png';
  const [src, setSrc] = useState(preferred);

  useEffect(() => {
    setSrc(preferred);
  }, [preferred]);

  return (
    <img
      src={src}
      alt={alt}
      className={cn('brand-logo', className)}
      width={1200}
      height={1720}
      onError={() => {
        if (src !== '/logo.png') setSrc('/logo.png');
      }}
    />
  );
}
