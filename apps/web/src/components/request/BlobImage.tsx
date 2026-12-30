import { useEffect, useRef, type ComponentProps } from 'react';

/** An <img> for a picture held in memory. Its object URL is freed with it. */
export function BlobImage({ blob, ...props }: ComponentProps<'img'> & { blob: Blob }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <img ref={ref} alt="" {...props} />;
}
