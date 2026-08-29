import { useEffect, useState } from "react";

export type TourStep = {
  target: string;
  title: string;
  body: string;
};

const STORAGE_KEY = "ailens-tour-v1";

/**
 * Dependency-free spotlight tour. Highlights elements marked with
 * data-tour="<target>" one step at a time. Runs once per browser
 * (localStorage flag) and can be restarted by bumping runToken.
 */
export function Tour({ steps, runToken = 0 }: { steps: TourStep[]; runToken?: number }) {
  const [step, setStep] = useState(-1);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  // Auto-start on first visit
  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const t = setTimeout(() => setStep(0), 900);
    return () => clearTimeout(t);
  }, []);

  // Manual restart
  useEffect(() => {
    if (runToken > 0) setStep(0);
  }, [runToken]);

  useEffect(() => {
    if (step < 0 || step >= steps.length) return;
    const update = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${steps[step]!.target}"]`);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const int = setInterval(update, 400);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      clearInterval(int);
    };
  }, [step, steps]);

  if (step < 0 || step >= steps.length || !rect) return null;

  const finish = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    setStep(-1);
  };

  const pad = 8;
  const spotTop = rect.top - pad;
  const spotLeft = rect.left - pad;
  const spotW = rect.width + pad * 2;
  const spotH = rect.height + pad * 2;

  const tipW = 300;
  const above = rect.top > 230;
  const tipTop = above ? Math.max(spotTop - 12, 12) : Math.min(spotTop + spotH + 12, window.innerHeight - 12);
  const tipLeft = Math.min(Math.max(spotLeft, 12), window.innerWidth - tipW - 12);
  const current = steps[step]!;
  const last = step === steps.length - 1;

  return (
    <>
      <div
        className="tour-spot"
        style={{ top: spotTop, left: spotLeft, width: spotW, height: spotH }}
      />
      <div
        className="tour-tip"
        style={{
          left: tipLeft,
          ...(above
            ? { top: tipTop, transform: "translateY(-100%)" }
            : { top: tipTop }),
        }}
      >
        <p className="micro mb-1.5 !text-[#D9FF3F]">
          Step {step + 1} of {steps.length}
        </p>
        <p className="text-[14px] font-semibold">{current.title}</p>
        <p className="mt-1 text-[13px] text-[#A0A39E] leading-relaxed">{current.body}</p>
        <div className="mt-4 flex items-center justify-between">
          <button className="text-[12px] text-[#A0A39E] hover:text-[#F4F5F3]" onClick={finish}>
            Skip
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                className="btn-ghost px-3 py-1.5 text-[12px]"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </button>
            )}
            <button
              className="btn-accent px-4 py-1.5 text-[12px]"
              onClick={() => (last ? finish() : setStep((s) => s + 1))}
            >
              {last ? "Start creating" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
