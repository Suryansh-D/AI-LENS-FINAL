import { useCallback, useRef, useState } from "react";

/** Draggable before/after comparison slider. */
export function BeforeAfter({
  beforeUrl,
  afterUrl,
}: {
  beforeUrl: string;
  afterUrl: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  const dragging = useRef(false);

  const update = useCallback((clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(98, Math.max(2, pct)));
  }, []);

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-xl select-none touch-none"
      style={{ aspectRatio: "auto" }}
      onPointerDown={(e) => {
        dragging.current = true;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        update(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging.current) update(e.clientX);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      <img src={afterUrl} alt="After" className="block w-full" draggable={false} />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt="Before"
          className="block w-full h-full object-cover"
          draggable={false}
        />
      </div>
      <div className="ba-handle" style={{ left: `${pos}%` }} />
      <span className="absolute top-3 left-3 micro glass px-2 py-1 rounded-md">Before</span>
      <span className="absolute top-3 right-3 micro glass px-2 py-1 rounded-md">After</span>
    </div>
  );
}
