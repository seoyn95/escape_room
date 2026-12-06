// 배경 그림을 "cover"로 깔았을 때, 그림이 실제로 그려진 위치와 크기를 계산한다.
// (배경 위치는 가로 가운데, 세로 위쪽 기준. Scene.module.css 와 같아야 한다)
// 방 그림 위 조사 지점을 그림 속 물건 자리에 맞추는 데 쓴다.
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
        // 화면이 그림보다 넓다: 가로를 꽉 채우고 아래쪽이 잘린다
        setRect({ left: 0, top: 0, width: w, height: w / imageAspect });
      } else {
        // 화면이 그림보다 길쭉하다: 세로를 꽉 채우고 양옆이 잘린다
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
