import { useEffect } from "react";
import { useLocation } from "wouter";
import { useSession } from "../lib/auth";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!session.isPending && !session.data) navigate("/sign-in");
  }, [session.isPending, session.data, navigate]);

  if (session.isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="micro pulse-dot">Loading</div>
      </div>
    );
  }
  if (!session.data) return null;
  return <>{children}</>;
}
