import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

export type CarouselItem = {
  value: string;
  label: string;
  hint?: string;
  thumb?: string | null;
  visual?: ReactNode;
};

export function OptionCarousel({
  label,
  items,
  value,
  onChange,
  suggested,
  cardWidth = 124,
}: {
  label: string;
  items: CarouselItem[];
  value: string;
  onChange: (v: string) => void;
  suggested?: string | null;
  cardWidth?: number;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateArrows = () => {
    const el = rowRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    const onResize = () => updateArrows();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  // Keep the selected card in view when the selection changes (e.g. applied suggestions)
  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
    if (!active) return;
    const left = active.offsetLeft - el.clientWidth / 2 + active.clientWidth / 2;
    el.scrollTo({ left, behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const nudge = (dir: number) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: "smooth" });
  };

  const selected = items.find((i) => i.value === value);

  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <p className="micro">{label}</p>
        <div className="flex items-center gap-2">
          {selected && (
            <span className="text-[12px] text-[#D9FF3F] font-medium truncate max-w-[160px]">
              {selected.label}
            </span>
          )}
          <div className="flex gap-1">
            <button
              className="carousel-arrow"
              onClick={() => nudge(-1)}
              disabled={!canLeft}
              aria-label={`Scroll ${label} left`}
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              className="carousel-arrow"
              onClick={() => nudge(1)}
              disabled={!canRight}
              aria-label={`Scroll ${label} right`}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="relative">
        <div
          ref={rowRef}
          onScroll={updateArrows}
          className="carousel-row flex gap-2.5 overflow-x-auto snap-x pb-1"
        >
          {items.map((it, i) => {
            const active = value === it.value;
            const isSuggested = suggested === it.value && !active;
            return (
              <button
                key={it.value}
                data-value={it.value}
                onClick={() => onChange(it.value)}
                className="carousel-card snap-start shrink-0 text-left group"
                style={{ width: cardWidth, animationDelay: `${Math.min(i, 10) * 35}ms` }}
                title={it.hint}
              >
                <div
                  className={`relative rounded-lg overflow-hidden border transition-all duration-200 ${
                    active
                      ? "border-[#D9FF3F] ring-2 ring-[rgba(217,255,63,0.35)]"
                      : "border-white/10 group-hover:border-white/30"
                  }`}
                >
                  {it.thumb ? (
                    <img
                      src={it.thumb}
                      alt={it.label}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div className="aspect-square w-full flex items-center justify-center bg-white/[0.04]">
                      {it.visual}
                    </div>
                  )}
                  {active && (
                    <span className="absolute top-1.5 right-1.5 bg-[#D9FF3F] text-black rounded-full p-1 shadow-lg">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  )}
                  {isSuggested && (
                    <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/75 border border-[rgba(217,255,63,0.5)] px-1.5 py-0.5 text-[9px] font-medium text-[#D9FF3F] uppercase tracking-wide">
                      Suggested
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1.5 text-[12px] font-medium truncate ${
                    active ? "text-[#D9FF3F]" : "text-[#F4F5F3]"
                  }`}
                >
                  {it.label}
                </p>
                {it.hint && (
                  <p className="text-[11px] text-[#A0A39E] leading-snug line-clamp-2">{it.hint}</p>
                )}
              </button>
            );
          })}
        </div>
        {canLeft && <div className="carousel-fade-left" />}
        {canRight && <div className="carousel-fade-right" />}
      </div>
    </div>
  );
}
