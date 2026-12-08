import React, { useCallback, useRef } from 'react';

interface TiltOptions {
  maxDeg?: number;
}

export function useTilt3D<T extends HTMLElement = HTMLElement>(options: TiltOptions = {}) {
  const { maxDeg = 6 } = options;
  const ref = useRef<T | null>(null);

  const updateTilt = useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const rx = ((0.5 - py) * 2 * maxDeg).toFixed(2);
      const ry = ((px - 0.5) * 2 * maxDeg).toFixed(2);
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    },
    [maxDeg]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      updateTilt(e.clientX, e.clientY);
    },
    [updateTilt]
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent<T>) => {
      if (e.touches.length > 0) {
        updateTilt(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    [updateTilt]
  );

  const resetTilt = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '30%');
  }, []);

  return {
    ref,
    tiltProps: {
      onPointerMove,
      onTouchMove,
      onPointerLeave: resetTilt,
      onTouchEnd: resetTilt,
    },
  };
}
