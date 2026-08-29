import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Aperture } from "lucide-react";
import { signIn, useSession } from "../lib/auth";

const REF_THUMBS = [
  "cinematic-teal",
  "editorial-flash",
  "fashion-red",
  "golden-hour",
  "high-key",
  "magazine-beauty",
  "moody-lowkey",
  "neon-rim",
  "overcast-outdoor",
  "street-film",
  "studio-headshot",
  "window-light",
].map((n) => `/refs/ref-${n}.webp`);

/**
 * Instant photos bursting out of the camera flash. Each item has a final
 * position (l, t in percent), a size, a resting rotation, a delay, and the
 * pixel offset (fx, fy) that places it back at the flash origin at frame zero.
 */
const BURST = [
  { l: 76, t: 6, w: 64, rot: 8, d: 0.95, fx: -62, fy: 109 },
  { l: 86, t: 22, w: 56, rot: -7, d: 1.0, fx: -114, fy: 26 },
  { l: 82, t: 44, w: 60, rot: 5, d: 1.05, fx: -94, fy: -88 },
  { l: 64, t: -2, w: 52, rot: -10, d: 1.1, fx: 0, fy: 151 },
  { l: 48, t: 2, w: 58, rot: 6, d: 1.15, fx: 83, fy: 130 },
  { l: 32, t: -2, w: 50, rot: -6, d: 1.2, fx: 166, fy: 151 },
  { l: 16, t: 8, w: 56, rot: 9, d: 1.25, fx: 250, fy: 99 },
  { l: 5, t: 26, w: 60, rot: -8, d: 1.3, fx: 307, fy: 5 },
  { l: 2, t: 48, w: 52, rot: 5, d: 1.35, fx: 322, fy: -109 },
  { l: 86, t: 62, w: 48, rot: -5, d: 1.4, fx: -114, fy: -182 },
  { l: 9, t: 68, w: 46, rot: 7, d: 1.45, fx: 286, fy: -213 },
  { l: 82, t: 82, w: 50, rot: -9, d: 1.5, fx: -94, fy: -286 },
  { l: 4, t: 85, w: 54, rot: 6, d: 1.55, fx: 312, fy: -302 },
  { l: 24, t: 91, w: 46, rot: -6, d: 1.6, fx: 208, fy: -333 },
  { l: 70, t: 92, w: 52, rot: 8, d: 1.65, fx: -31, fy: -338 },
  { l: 45, t: 95, w: 44, rot: -7, d: 1.7, fx: 99, fy: -354 },
];

export default function LandingPage() {
  const session = useSession();
  const [, navigate] = useLocation();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (session.data) {
      navigate("/studio");
      return;
    }
    setError(null);
    setStarting(true);
    const res = await signIn.anonymous();
    if (res.error) {
      setStarting(false);
      setError(res.error.message ?? "Could not start a session");
      return;
    }
    window.location.assign("/studio");
  };

  return (
    <div className="min-h-screen hero-glow flex flex-col overflow-x-clip">
      <header className="mx-auto w-full max-w-6xl px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium tracking-tight">
          <Aperture className="size-5 text-[#D9FF3F]" />
          AI Lens
        </div>
        <nav className="flex items-center gap-3">
          {session.data ? (
            <Link to="/dashboard" className="btn-accent px-4 py-2 text-sm">
              Open studio
            </Link>
          ) : (
            <Link to="/sign-in" className="btn-ghost px-4 py-2 text-sm">
              Sign in
            </Link>
          )}
        </nav>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-12 lg:pt-20 pb-16 flex-1 grid lg:grid-cols-2 gap-12 lg:gap-6 items-center">
        <div className="text-center lg:text-left order-2 lg:order-1">
          <h1 className="display fade-up text-5xl sm:text-6xl xl:text-7xl leading-[0.95]">
            Your AI <span className="text-[#D9FF3F]">photographer</span>
          </h1>
          <p className="fade-up fade-up-1 mt-6 text-base sm:text-lg text-[#A0A39E] max-w-md mx-auto lg:mx-0">
            Upload an image or write a prompt. Get two professional shots back.
          </p>
          <div className="fade-up fade-up-2 mt-9 flex flex-col items-center lg:items-start gap-3">
            <button
              className="btn-accent px-8 py-3.5 text-[15px]"
              onClick={start}
              disabled={starting}
            >
              {starting ? "Opening your studio" : "Start creating"}
            </button>
            <span className="text-xs text-[#A0A39E]">Free. No sign up needed.</span>
            {error && <p className="text-sm text-[#FF4D4D]">{error}</p>}
          </div>
          <div className="fade-up fade-up-3 mt-12 flex items-center justify-center lg:justify-start gap-6 text-[12px] font-mono text-[#A0A39E]">
            <span>85mm f/2.0</span>
            <span>Rembrandt key</span>
            <span>Subject locked</span>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <div className="hero-figure-wrap">
            <img
              src="/images/hero-figure.webp"
              alt="Shadow figure taking a photo with a camera"
              className="hero-figure"
              width={900}
              height={900}
            />
            <span className="hero-flash" aria-hidden />
            {BURST.map((b, i) => (
              <img
                key={i}
                src={REF_THUMBS[i % REF_THUMBS.length]}
                alt=""
                aria-hidden
                loading="lazy"
                className="burst-photo"
                style={
                  {
                    "--l": `${b.l}%`,
                    "--t": `${b.t}%`,
                    "--w": `${b.w}px`,
                    "--rot": `${b.rot}deg`,
                    "--d": `${b.d}s`,
                    "--fx": `${b.fx}px`,
                    "--fy": `${b.fy}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
          <p className="mt-4 text-center text-[11px] font-mono uppercase tracking-[0.18em] text-[#A0A39E] burst-caption">
            One flash. A hundred takes.
          </p>
        </div>
      </section>

      <footer className="relative mt-auto">
        <div className="pixel-fade" aria-hidden />
        <div className="relative mx-auto w-full max-w-6xl px-6 pb-8 pt-28 flex items-center justify-between text-[12px] text-[#A0A39E]">
          <span>AI Lens</span>
          <span className="font-mono">AI. LENS</span>
        </div>
      </footer>
    </div>
  );
}
