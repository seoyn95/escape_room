import { useEffect, useRef, useState } from 'react';

export interface CoverRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function useCoverRect<T extends HTMLElement>(imageAspect: number) {
  const ref = useRef<T>(null);
  const [rect, setRect] = useState<CoverRect | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const w = element.clientWidth;
      const h = element.clientHeight;
      if (w === 0 || h === 0) return;
      if (w / h > imageAspect) {
        setRect({ left: 0, top: 0, width: w, height: w / imageAspect });
      } else {
        const width = h * imageAspect;
        setRect({ left: (w - width) / 2, top: 0, width, height: h });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [imageAspect]);

  return { ref, rect };
}
