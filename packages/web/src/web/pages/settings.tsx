import { useState } from "react";
import { useLocation } from "wouter";
import { Database, KeyRound, Lock, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { Shell } from "../components/shell";
import { authClient, signOut, useSession } from "../lib/auth";
import { useDeleteAccount, useStorageUsage } from "../queries/settings";
import { formatBytes } from "../lib/options";

export default function SettingsPage() {
  const session = useSession();
  const [, navigate] = useLocation();
  const usage = useStorageUsage();
  const deleteAccount = useDeleteAccount();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<string | null>(null);
  const [pwPending, setPwPending] = useState(false);

  const [deleteText, setDeleteText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const changePassword = async () => {
    setPwStatus(null);
    if (newPassword.length < 8) {
      setPwStatus("New password must be at least 8 characters.");
      return;
    }
    setPwPending(true);
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setPwPending(false);
    if (error) {
      setPwStatus(error.message ?? "Could not change password.");
    } else {
      setPwStatus("Password updated. Other sessions were signed out.");
      setCurrentPassword("");
      setNewPassword("");
    }
  };

  const onDeleteAccount = () => {
    setDeleteError(null);
    if (deleteText !== "DELETE") {
      setDeleteError("Type DELETE to confirm.");
      return;
    }
    deleteAccount.mutate(
      { confirm: "DELETE" },
      {
        onSuccess: async () => {
          await signOut();
          navigate("/");
        },
        onError: (e) => setDeleteError(e.message || "Could not delete account."),
      },
    );
  };

  const user = session.data?.user;

  return (
    <Shell>
      <p className="micro">Settings</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Account</h1>

      <div className="mt-8 grid lg:grid-cols-2 gap-5 max-w-5xl">
        <section className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <UserRound className="size-4 text-[#D9FF3F]" />
            <h2 className="text-sm font-medium">Profile</h2>
          </div>
          <div className="space-y-3">
            <div>
              <p className="micro">Name</p>
              <p className="mt-1 text-sm">{user?.name || "Not set"}</p>
            </div>
            <div>
              <p className="micro">Email</p>
              <p className="mt-1 text-sm">{user?.email}</p>
            </div>
            <div>
              <p className="micro">Plan</p>
              <p className="mt-1 text-sm">
                Free MVP <span className="text-[#A0A39E]">unlimited while in beta</span>
              </p>
            </div>
          </div>
        </section>

        <section className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="size-4 text-[#D9FF3F]" />
            <h2 className="text-sm font-medium">Change password</h2>
          </div>
          <div className="space-y-3">
            <input
              type="password"
              className="input-dark w-full px-3 py-2 text-sm"
              placeholder="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
            <input
              type="password"
              className="input-dark w-full px-3 py-2 text-sm"
              placeholder="New password, 8 characters minimum"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
            {pwStatus && (
              <p
                className={`text-[12px] ${
                  pwStatus.startsWith("Password updated") ? "text-[#D9FF3F]" : "text-red-400"
                }`}
              >
                {pwStatus}
              </p>
            )}
            <button
              className="btn-accent px-4 py-2 text-[13px]"
              onClick={changePassword}
              disabled={pwPending || !currentPassword || !newPassword}
            >
              {pwPending ? "Updating" : "Update password"}
            </button>
          </div>
        </section>

        <section className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Database className="size-4 text-[#D9FF3F]" />
            <h2 className="text-sm font-medium">Storage</h2>
          </div>
          {usage.isLoading ? (
            <div className="h-16 animate-pulse bg-white/5 rounded-lg" />
          ) : usage.data ? (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="micro">Used</p>
                <p className="mt-1 text-lg font-semibold">{formatBytes(usage.data.totalBytes)}</p>
              </div>
              <div>
                <p className="micro">Images</p>
                <p className="mt-1 text-lg font-semibold">{usage.data.assetCount}</p>
              </div>
              <div>
                <p className="micro">Generations</p>
                <p className="mt-1 text-lg font-semibold">{usage.data.generationCount}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A0A39E]">Could not load storage usage.</p>
          )}
        </section>

        <section className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="size-4 text-[#D9FF3F]" />
            <h2 className="text-sm font-medium">Privacy</h2>
          </div>
          <div className="space-y-3 text-sm text-[#A0A39E]">
            <p className="flex items-start gap-2">
              <Lock className="size-4 mt-0.5 shrink-0" />
              Your images are private. They are stored in a private bucket and served only through
              short-lived signed URLs tied to your account.
            </p>
            <p>
              Every output carries the AI. LENS watermark. Deleting a project removes its images
              from storage.
            </p>
          </div>
        </section>

        <section className="glass rounded-xl p-6 lg:col-span-2 border border-red-500/20">
          <div className="flex items-center gap-2 mb-4">
            <Trash2 className="size-4 text-red-400" />
            <h2 className="text-sm font-medium">Delete account</h2>
          </div>
          <p className="text-sm text-[#A0A39E]">
            This permanently removes your account, projects, generations, and every stored image.
            There is no undo.
          </p>
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <input
              className="input-dark px-3 py-2 text-sm w-48"
              placeholder="Type DELETE to confirm"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
            />
            <button
              className="px-4 py-2 text-[13px] rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors disabled:opacity-50"
              onClick={onDeleteAccount}
              disabled={deleteAccount.isPending || deleteText !== "DELETE"}
            >
              {deleteAccount.isPending ? "Deleting" : "Delete my account"}
            </button>
            {deleteError && <p className="text-[12px] text-red-400">{deleteError}</p>}
          </div>
        </section>
      </div>
    </Shell>
  );
}
