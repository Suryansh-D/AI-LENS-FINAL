import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Bookmark, Download, ImageIcon, Search } from "lucide-react";
import { Shell } from "../components/shell";
import { useLibrary } from "../queries/library";
import { useSaveGeneration, usePresets } from "../queries/studio";

const SUBJECT_TYPES = ["portrait", "product", "food", "fashion", "interior", "landscape"];

export default function LibraryPage() {
  const [search, setSearch] = useState("");
  const [subjectType, setSubjectType] = useState<string | undefined>(undefined);
  const [style, setStyle] = useState<string | undefined>(undefined);
  const [savedOnly, setSavedOnly] = useState(false);

  const library = useLibrary({
    search: search || undefined,
    subjectType,
    style,
    savedOnly: savedOnly || undefined,
  });
  const presets = usePresets();
  const saveGen = useSaveGeneration();

  const styleNames = useMemo(
    () => (presets.data ?? []).map((p) => p.name).slice(0, 16),
    [presets.data],
  );

  return (
    <Shell>
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="micro">Library</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">All outputs</h1>
        </div>
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A0A39E]" />
          <input
            className="input-dark pl-9 pr-4 py-2 text-sm w-64"
            placeholder="Search shoots, styles, lenses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="micro w-16 shrink-0">Subject</span>
          {SUBJECT_TYPES.map((s) => (
            <button
              key={s}
              className="chip px-3 py-1.5 text-[12px] capitalize"
              data-active={subjectType === s || undefined}
              onClick={() => setSubjectType(subjectType === s ? undefined : s)}
            >
              {s}
            </button>
          ))}
          <button
            className={`chip px-3 py-1.5 text-[12px] flex items-center gap-1.5 ${
              savedOnly ? "text-[#D9FF3F]" : ""
            }`}
            data-active={savedOnly || undefined}
            onClick={() => setSavedOnly(!savedOnly)}
          >
            <Bookmark className={`size-3.5 ${savedOnly ? "fill-current" : ""}`} />
            Saved only
          </button>
        </div>
        {styleNames.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="micro w-16 shrink-0">Style</span>
            {styleNames.map((s) => (
              <button
                key={s}
                className="chip px-3 py-1.5 text-[12px]"
                data-active={style === s || undefined}
                onClick={() => setStyle(style === s ? undefined : s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="mt-8">
        {library.isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="glass rounded-xl aspect-square animate-pulse" />
            ))}
          </div>
        ) : library.data && library.data.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {library.data.map((item) => (
              <div key={item.generationId} className="glass rounded-xl overflow-hidden group">
                <Link to={`/projects/${item.projectId}`} className="block relative">
                  <img
                    src={item.url}
                    alt={item.projectTitle}
                    className="w-full aspect-square object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/projects/${item.projectId}`}
                      className="text-[13px] font-medium truncate hover:text-[#D9FF3F] transition-colors"
                    >
                      {item.projectTitle}
                    </Link>
                    <button
                      className={`shrink-0 p-1.5 rounded-md hover:bg-white/5 transition-colors ${
                        item.saved ? "text-[#D9FF3F]" : "text-[#A0A39E]"
                      }`}
                      onClick={() =>
                        saveGen.mutate({ generationId: item.generationId, saved: !item.saved })
                      }
                    >
                      <Bookmark className={`size-4 ${item.saved ? "fill-current" : ""}`} />
                    </button>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-[11px] text-[#A0A39E] truncate">
                      {[item.style, item.lens].filter(Boolean).join(" · ") || "Custom"}
                    </p>
                    <a
                      href={`/api/download/${item.assetId}?format=png`}
                      className="shrink-0 p-1.5 rounded-md hover:bg-white/5 text-[#A0A39E] hover:text-[#F4F5F3] transition-colors"
                    >
                      <Download className="size-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl p-12 text-center">
            <ImageIcon className="size-8 mx-auto text-[#A0A39E]" />
            <p className="mt-3 text-sm text-[#A0A39E]">
              {search || subjectType || style || savedOnly
                ? "Nothing matches these filters."
                : "No outputs yet. Head to the Studio to create your first shoot."}
            </p>
            <Link to="/studio" className="btn-accent inline-block mt-5 px-5 py-2.5 text-sm">
              Open Studio
            </Link>
          </div>
        )}
      </section>
    </Shell>
  );
}
