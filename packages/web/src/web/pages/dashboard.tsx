import { useLocation, Link } from "wouter";
import { FolderOpen, ImageIcon, Plus, Trash2 } from "lucide-react";
import { Shell } from "../components/shell";
import { useCreateProject, useDeleteProject, useProjects } from "../queries/projects";
import { useSession } from "../lib/auth";

export default function DashboardPage() {
  const [, navigate] = useLocation();
  const session = useSession();
  const projects = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  const startShoot = () => {
    createProject.mutate(
      { title: "Untitled shoot", mode: "upload" },
      { onSuccess: (p) => navigate(`/studio?project=${p.id}`) },
    );
  };

  const firstName = session.data?.user?.name?.split(" ")[0] ?? "there";

  return (
    <Shell>
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="micro">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Welcome back, {firstName}
          </h1>
        </div>
        <button
          className="btn-accent px-5 py-2.5 text-sm flex items-center gap-2"
          onClick={startShoot}
          disabled={createProject.isPending}
        >
          <Plus className="size-4" />
          {createProject.isPending ? "Creating" : "New shoot"}
        </button>
      </div>

      <section className="mt-8">
        <p className="micro mb-3">Recent projects</p>
        {projects.isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-xl aspect-[4/3] animate-pulse" />
            ))}
          </div>
        ) : projects.data && projects.data.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {projects.data.map((p) => (
              <div key={p.id} className="glass rounded-xl overflow-hidden group relative">
                <Link to={`/projects/${p.id}`} className="block">
                  <div className="aspect-[4/3] bg-white/5 flex items-center justify-center overflow-hidden">
                    {p.coverUrl ? (
                      <img
                        src={p.coverUrl}
                        alt={p.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <ImageIcon className="size-8 text-[#A0A39E]" />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="font-medium text-sm truncate">{p.title}</p>
                    <p className="mt-1 text-[12px] text-[#A0A39E] font-mono">
                      {p.outputs} outputs
                    </p>
                  </div>
                </Link>
                <button
                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity hover:text-[#FF4D4D]"
                  title="Delete project"
                  onClick={() => {
                    if (confirm("Delete this project and its images?")) {
                      deleteProject.mutate({ id: p.id });
                    }
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl p-12 text-center">
            <FolderOpen className="size-8 text-[#A0A39E] mx-auto" />
            <p className="mt-4 font-medium">No shoots yet</p>
            <p className="mt-1 text-sm text-[#A0A39E]">
              Start your first shoot and get two professional outputs in about a minute.
            </p>
            <button
              className="btn-accent px-5 py-2.5 text-sm mt-6"
              onClick={startShoot}
              disabled={createProject.isPending}
            >
              Start a shoot
            </button>
          </div>
        )}
      </section>

      <section className="mt-10 grid sm:grid-cols-3 gap-4">
        <Link to="/studio" className="glass rounded-xl p-6 hover:bg-white/10 transition-colors">
          <p className="font-medium text-sm">Open Studio</p>
          <p className="mt-1 text-[13px] text-[#A0A39E]">Upload, direct, generate</p>
        </Link>
        <Link to="/library" className="glass rounded-xl p-6 hover:bg-white/10 transition-colors">
          <p className="font-medium text-sm">Library</p>
          <p className="mt-1 text-[13px] text-[#A0A39E]">Every output you have created</p>
        </Link>
        <Link to="/settings" className="glass rounded-xl p-6 hover:bg-white/10 transition-colors">
          <p className="font-medium text-sm">Settings</p>
          <p className="mt-1 text-[13px] text-[#A0A39E]">Profile, storage, account</p>
        </Link>
      </section>
    </Shell>
  );
}
