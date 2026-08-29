import { useState } from "react";
import { Minus, Plus, Search, Shield, ShieldOff } from "lucide-react";
import { Shell } from "../components/shell";
import { useSession } from "../lib/auth";
import {
  useAdminMe,
  useAdminOverview,
  useAdminUsers,
  useGrantCredits,
  useSetAdmin,
} from "../queries/admin";

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="glass rounded-xl px-4 py-3.5">
      <p className="micro">{label}</p>
      <p className="mt-1 font-mono text-xl text-[#F4F5F3]">{value}</p>
    </div>
  );
}

export default function AdminPage() {
  const me = useAdminMe();
  const session = useSession();
  const isAdmin = Boolean(me.data?.isAdmin);

  const overview = useAdminOverview(isAdmin);
  const [search, setSearch] = useState("");
  const users = useAdminUsers(search, isAdmin);
  const grant = useGrantCredits();
  const setAdmin = useSetAdmin();

  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const myId = session.data?.user?.id;

  if (me.isLoading) {
    return (
      <Shell>
        <div className="glass rounded-xl p-10 text-center text-sm text-[#A0A39E]">
          Checking access
        </div>
      </Shell>
    );
  }

  if (!isAdmin) {
    return (
      <Shell>
        <div className="glass rounded-xl p-10 max-w-md mx-auto mt-16 text-center">
          <Shield className="size-6 mx-auto text-[#A0A39E]" />
          <h1 className="mt-3 text-lg font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-[#A0A39E]">
            This page is limited to administrators. Ask an existing admin to grant you access.
          </p>
        </div>
      </Shell>
    );
  }

  const addCredits = (userId: string) => {
    const raw = amounts[userId] ?? "10";
    const amount = Number.parseInt(raw, 10);
    if (!Number.isInteger(amount) || amount === 0) {
      setFeedback("Enter a nonzero whole number of credits.");
      return;
    }
    grant.mutate(
      { userId, amount },
      {
        onSuccess: (r) =>
          setFeedback(`Bonus credits for user updated to ${r.bonusCredits}.`),
        onError: (e) => setFeedback(e.message || "Could not update credits."),
      },
    );
  };

  const toggleAdmin = (userId: string, next: boolean) => {
    setAdmin.mutate(
      { userId, isAdmin: next },
      {
        onSuccess: (r) =>
          setFeedback(r.isAdmin ? "Admin access granted." : "Admin access removed."),
        onError: (e) => setFeedback(e.message || "Could not update admin access."),
      },
    );
  };

  return (
    <Shell>
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="micro">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Control room</h1>
        </div>
        {feedback && (
          <p className="text-[13px] text-[#D9FF3F]" role="status">
            {feedback}
          </p>
        )}
      </div>

      <section className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total users" value={overview.data?.totalUsers ?? "-"} />
        <StatCard label="Members" value={overview.data?.registeredUsers ?? "-"} />
        <StatCard label="Guests" value={overview.data?.guestUsers ?? "-"} />
        <StatCard label="Admins" value={overview.data?.adminUsers ?? "-"} />
        <StatCard label="Images generated" value={overview.data?.imagesGenerated ?? "-"} />
        <StatCard label="Shoots today" value={overview.data?.imagesToday ?? "-"} />
        <StatCard label="Projects" value={overview.data?.projects ?? "-"} />
        <StatCard label="Bonus credits granted" value={overview.data?.bonusCreditsGranted ?? "-"} />
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="micro">Users</p>
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A0A39E]" />
            <input
              aria-label="Search users by email or name"
              placeholder="Search email or name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/[0.06] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-[13px] w-64 outline-none focus:border-[#D9FF3F]/40"
            />
          </div>
        </div>

        <div className="mt-3 glass rounded-xl overflow-x-auto">
          <table className="w-full text-[13px] min-w-[860px]">
            <thead>
              <tr className="border-b border-white/10 text-left">
                <th className="micro font-normal px-4 py-3">User</th>
                <th className="micro font-normal px-4 py-3">Type</th>
                <th className="micro font-normal px-4 py-3">Joined</th>
                <th className="micro font-normal px-4 py-3">Images</th>
                <th className="micro font-normal px-4 py-3">Projects</th>
                <th className="micro font-normal px-4 py-3">Credits</th>
                <th className="micro font-normal px-4 py-3">Bonus</th>
                <th className="micro font-normal px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.isLoading && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#A0A39E]">
                    Loading users
                  </td>
                </tr>
              )}
              {users.data?.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#A0A39E]">
                    No users match this search.
                  </td>
                </tr>
              )}
              {users.data?.map((u) => {
                const self = u.id === myId;
                return (
                  <tr key={u.id} className="border-b border-white/5 last:border-0 align-middle">
                    <td className="px-4 py-3">
                      <p className="text-[#F4F5F3]">{u.email}</p>
                      <p className="text-[12px] text-[#A0A39E]">
                        {u.name}
                        {self ? " (you)" : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {u.isAdmin ? (
                        <span className="rounded-full bg-[rgba(217,255,63,0.12)] text-[#D9FF3F] px-2.5 py-1 text-[11px]">
                          Admin
                        </span>
                      ) : u.isAnonymous ? (
                        <span className="rounded-full bg-white/[0.07] text-[#A0A39E] px-2.5 py-1 text-[11px]">
                          Guest
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/[0.07] text-[#F4F5F3] px-2.5 py-1 text-[11px]">
                          Member
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#A0A39E] whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-mono">{u.imagesGenerated}</td>
                    <td className="px-4 py-3 font-mono">{u.projectsCount}</td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {u.creditsLeft} / {u.creditsTotal}
                    </td>
                    <td className="px-4 py-3 font-mono">{u.bonusCredits}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          aria-label={`Credits amount for ${u.email}`}
                          type="number"
                          step={1}
                          value={amounts[u.id] ?? "10"}
                          onChange={(e) =>
                            setAmounts((m) => ({ ...m, [u.id]: e.target.value }))
                          }
                          className="w-16 bg-white/[0.06] border border-white/10 rounded-lg px-2 py-1.5 text-[13px] font-mono outline-none focus:border-[#D9FF3F]/40"
                        />
                        <button
                          className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                          disabled={grant.isPending}
                          onClick={() => addCredits(u.id)}
                        >
                          <Plus className="size-3.5" />
                          Add credits
                        </button>
                        {u.isAdmin ? (
                          <button
                            className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5 disabled:opacity-40"
                            disabled={self || setAdmin.isPending}
                            title={self ? "You cannot remove your own admin access" : undefined}
                            onClick={() => toggleAdmin(u.id, false)}
                          >
                            <ShieldOff className="size-3.5" />
                            Remove admin
                          </button>
                        ) : (
                          <button
                            className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                            disabled={setAdmin.isPending}
                            onClick={() => toggleAdmin(u.id, true)}
                          >
                            <Shield className="size-3.5" />
                            Make admin
                          </button>
                        )}
                        {u.bonusCredits > 0 && (
                          <button
                            className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                            disabled={grant.isPending}
                            onClick={() =>
                              grant.mutate(
                                { userId: u.id, amount: -u.bonusCredits },
                                {
                                  onSuccess: () => setFeedback("Bonus credits cleared."),
                                  onError: (e) =>
                                    setFeedback(e.message || "Could not update credits."),
                                },
                              )
                            }
                          >
                            <Minus className="size-3.5" />
                            Clear bonus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[12px] text-[#A0A39E]">
          Base allowance is 10 credits per account. Bonus credits add on top and each image costs
          1 credit. Showing up to 200 most recent users.
        </p>
      </section>
    </Shell>
  );
}
