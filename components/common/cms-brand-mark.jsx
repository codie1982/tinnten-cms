import Image from 'next/image';
import mutibaMark from '@/public/media/app/mutiba-mark.png';

export function CmsBrandMark({ size = 32 }) {
  return (
    <Image
      src={mutibaMark}
      alt=""
      width={size}
      height={size}
      loading="eager"
      className="shrink-0"
      unoptimized
    />
  );
}
