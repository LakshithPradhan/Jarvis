import React, { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  hoveringSpacecraft: boolean;
  disabled?: boolean;
}

export const CustomCursor: React.FC<CustomCursorProps> = ({
  hoveringSpacecraft,
  disabled = false,
}) => {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [ripple, setRipple] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
      setIsTouchDevice(coarse);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    if (disabled || isTouchDevice) return;

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);
    };

    const onLeave = () => setVisible(false);

    const onDown = () => {
      setRipple(true);
      window.setTimeout(() => setRipple(false), 260);
    };

    const animate = () => {
      curX += (targetX - curX) * 0.22;
      curY += (targetY - curY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [disabled, isTouchDevice]);

  if (disabled || isTouchDevice || !visible) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[100] will-change-transform"
    >
      <div
        className={`rounded-full transition-all duration-200 flex items-center justify-center ${
          hoveringSpacecraft
            ? 'w-16 h-16 bg-[#2c382f]/40 border border-[#dcff3c]/80 backdrop-blur-[2px] shadow-[0_0_24px_rgba(220,255,60,0.28)]'
            : 'w-6 h-6 bg-[#243027]/55 border border-white/35 backdrop-blur-[1px]'
        } ${ripple ? 'scale-75' : 'scale-100'}`}
      >
        {hoveringSpacecraft && (
          <div className="w-2 h-2 rounded-full bg-[#dcff3c]" />
        )}
      </div>
    </div>
  );
};
