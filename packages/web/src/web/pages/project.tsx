import { useMemo, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Download,
  ImageIcon,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Shell } from "../components/shell";
import { useDeleteProject, useProject, useRenameProject } from "../queries/projects";
import { useSaveGeneration } from "../queries/studio";

const FORMATS = ["png", "jpg", "webp"] as const;

export default function ProjectPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const project = useProject(params.id ?? "");
  const rename = useRenameProject();
  const deleteProject = useDeleteProject();
  const saveGen = useSaveGeneration();

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const data = project.data;

  const assetById = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>["assets"][number]>();
    for (const a of data?.assets ?? []) map.set(a.id, a);
    return map;
  }, [data]);

  const batches = useMemo(() => {
    const completed = (data?.generations ?? []).filter((g) => g.status === "completed");
    const groups = new Map<string, typeof completed>();
    for (const g of completed) {
      const key = g.batchId ?? g.id;
      const arr = groups.get(key) ?? [];
      arr.push(g);
      groups.set(key, arr);
    }
    return Array.from(groups.entries()).map(([batchId, gens]) => ({
      batchId,
      gens: gens.sort((a, b) => a.variationIndex - b.variationIndex),
      createdAt: gens[0]!.createdAt,
    }));
  }, [data]);

  const sourceAssets = (data?.assets ?? []).filter((a) => a.type === "original");

  if (project.isLoading) {
    return (
      <Shell>
        <div className="glass rounded-xl h-40 animate-pulse" />
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <div className="glass rounded-xl p-10 text-center">
          <p className="text-sm text-[#A0A39E]">Project not found.</p>
          <Link to="/dashboard" className="btn-ghost inline-flex items-center gap-2 mt-4 px-4 py-2 text-[13px]">
            <ArrowLeft className="size-4" /> Back to dashboard
          </Link>
        </div>
      </Shell>
    );
  }

  const saveTitle = () => {
    const next = title.trim();
    if (next && next !== data.project.title) {
      rename.mutate({ id: data.project.id, title: next });
    }
    setEditing(false);
  };

  return (
    <Shell>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/dashboard" className="btn-ghost p-2 rounded-lg shrink-0">
            <ArrowLeft className="size-4" />
          </Link>
          {editing ? (
            <div className="flex items-center gap-2">
              <input
                className="input-dark px-3 py-1.5 text-lg font-semibold w-64"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTitle();
                  if (e.key === "Escape") setEditing(false);
                }}
                autoFocus
              />
              <button className="btn-accent p-2 rounded-lg" onClick={saveTitle}>
                <Check className="size-4" />
              </button>
              <button className="btn-ghost p-2 rounded-lg" onClick={() => setEditing(false)}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight truncate">{data.project.title}</h1>
              <button
                className="btn-ghost p-2 rounded-lg shrink-0"
                onClick={() => {
                  setTitle(data.project.title);
                  setEditing(true);
                }}
              >
                <Pencil className="size-4" />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/studio?project=${data.project.id}`}
            className="btn-accent px-4 py-2 text-[13px] flex items-center gap-2"
          >
            <Sparkles className="size-4" /> Open in Studio
          </Link>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[#A0A39E]">Delete this project?</span>
              <button
                className="btn-ghost px-3 py-2 text-[13px] text-red-400"
                onClick={() =>
                  deleteProject.mutate(
                    { id: data.project.id },
                    { onSuccess: () => navigate("/dashboard") },
                  )
                }
                disabled={deleteProject.isPending}
              >
                {deleteProject.isPending ? "Deleting" : "Confirm"}
              </button>
              <button className="btn-ghost px-3 py-2 text-[13px]" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-ghost p-2 rounded-lg" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="size-4 text-[#A0A39E]" />
            </button>
          )}
        </div>
      </div>

      <p className="micro mt-2">
        {data.project.subjectType ? `${data.project.subjectType} shoot` : "Shoot"} created{" "}
        {new Date(data.project.createdAt).toLocaleDateString()}
      </p>

      {sourceAssets.length > 0 && (
        <section className="mt-8">
          <p className="micro mb-3">Source images</p>
          <div className="flex gap-3 flex-wrap">
            {sourceAssets.map((a) => (
              <div key={a.id} className="glass rounded-xl overflow-hidden w-32 h-32">
                <img src={a.url} alt="Source" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <p className="micro mb-3">Generations</p>
        {batches.length === 0 ? (
          <div className="glass rounded-xl p-10 text-center">
            <ImageIcon className="size-8 mx-auto text-[#A0A39E]" />
            <p className="mt-3 text-sm text-[#A0A39E]">No outputs yet. Open this project in Studio to shoot.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {batches.map((batch) => (
              <div key={batch.batchId}>
                <p className="text-[12px] text-[#A0A39E] mb-3">
                  {new Date(batch.createdAt).toLocaleString()}
                  {batch.gens[0]?.stylePreset ? ` · ${batch.gens[0].stylePreset}` : ""}
                  {batch.gens[0]?.lens ? ` · ${batch.gens[0].lens}` : ""}
                </p>
                <div className="grid sm:grid-cols-2 gap-4 max-w-4xl">
                  {batch.gens.map((g) => {
                    const asset = g.watermarkedAssetId ? assetById.get(g.watermarkedAssetId) : undefined;
                    return (
                      <div key={g.id} className="glass rounded-xl overflow-hidden">
                        {asset ? (
                          <img src={asset.url} alt="Output" className="w-full object-cover" />
                        ) : (
                          <div className="aspect-square bg-white/5 flex items-center justify-center">
                            <ImageIcon className="size-6 text-[#A0A39E]" />
                          </div>
                        )}
                        <div className="p-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {FORMATS.map((fmt) => (
                              <a
                                key={fmt}
                                href={`/api/download/${g.watermarkedAssetId}?format=${fmt}`}
                                className="btn-ghost px-2 py-1 text-[11px] uppercase tracking-wide flex items-center gap-1"
                              >
                                <Download className="size-3" /> {fmt}
                              </a>
                            ))}
                          </div>
                          <button
                            className={`btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5 ${
                              g.saved ? "text-[#D9FF3F]" : "text-[#A0A39E]"
                            }`}
                            onClick={() => saveGen.mutate({ generationId: g.id, saved: !g.saved })}
                          >
                            <Bookmark className={`size-3.5 ${g.saved ? "fill-current" : ""}`} />
                            {g.saved ? "Saved" : "Save"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}
