"use client";

import { useEffect, useRef } from "react";

/** The headline thickens under the pointer, then settles. Still text if motion is off. */
export function LivingLine({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const letters = [...root.querySelectorAll<HTMLElement>("[data-letter]")];
    let frame = 0;
    let x = 0;
    let y = 0;
    let active = false;

    const paint = () => {
      frame = 0;
      for (const letter of letters) {
        const box = letter.getBoundingClientRect();
        const distance = Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
        const near = active ? Math.max(0, 1 - distance / 150) : 0;
        letter.style.fontWeight = String(Math.round(500 + near * 280));
        letter.style.fontVariationSettings = `"SOFT" ${Math.round(near * 50)}, "opsz" 72`;
      }
    };

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      active = true;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      active = false;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <h1 ref={ref} className={className}>
      {[...text].map((char, index) =>
        char === " " ? (
          " "
        ) : (
          <span key={index} data-letter="">
            {char}
          </span>
        ),
      )}
    </h1>
  );
}
