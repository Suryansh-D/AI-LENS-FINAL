import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Aperture } from "lucide-react";
import { signIn, signUp } from "../lib/auth";

export default function SignUpPage() {
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const guest = async () => {
    setError(null);
    setGuestLoading(true);
    const res = await signIn.anonymous();
    setGuestLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Guest sign in failed");
      return;
    }
    window.location.assign("/studio");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    const res = await signUp.email({ name: name || email.split("@")[0]!, email, password });
    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Sign up failed");
      return;
    }
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen hero-glow flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center justify-center gap-2 font-semibold mb-8">
          <Aperture className="size-5 text-[#D9FF3F]" />
          AI Lens
        </Link>
        <div className="glass rounded-xl p-7">
          <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-[#A0A39E]">Free while in early access</p>
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div>
              <label className="micro block mb-2">Name</label>
              <input
                className="input-dark"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="micro block mb-2">Email</label>
              <input
                type="email"
                required
                className="input-dark"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="micro block mb-2">Password</label>
              <input
                type="password"
                required
                className="input-dark"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-[#FF4D4D]">{error}</p>}
            <button type="submit" className="btn-accent w-full py-2.5 text-sm" disabled={loading}>
              {loading ? "Creating account" : "Create account"}
            </button>
          </form>
          <div className="mt-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="micro text-[#A0A39E]">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>
          <button
            type="button"
            onClick={guest}
            disabled={guestLoading}
            className="mt-5 w-full rounded-lg border border-white/15 py-2.5 text-sm text-[#EDEEEB] transition hover:border-[#D9FF3F]/50 hover:text-white disabled:opacity-60"
          >
            {guestLoading ? "Starting guest session" : "Try as a guest"}
          </button>
          <p className="mt-2 text-center text-xs text-[#A0A39E]">
            No account needed. Create one later to keep your work.
          </p>
        </div>
        <p className="mt-5 text-center text-sm text-[#A0A39E]">
          Already have an account?{" "}
          <Link to="/sign-in" className="text-[#D9FF3F] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
