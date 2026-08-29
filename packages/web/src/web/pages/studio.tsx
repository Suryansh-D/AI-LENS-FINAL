import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams, Link } from "wouter";
import {
  Aperture,
  Ban,
  Bookmark,
  Camera,
  Check,
  Diamond,
  Download,
  ImagePlus,
  Images,
  Layers,
  Leaf,
  Loader2,
  Maximize2,
  Paintbrush,
  PenLine,
  Plus,
  Ratio as RatioIcon,
  RefreshCw,
  Sparkles,
  Sun,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import { Shell } from "../components/shell";
import { BeforeAfter } from "../components/before-after";
import { OptionCarousel } from "../components/option-carousel";
import { Tour, type TourStep } from "../components/tour";
import { useCreateProject, useProject } from "../queries/projects";
import {
  shootErrorMessage,
  useAnalyze,
  useEnhance,
  useGenerate,
  usePresets,
  useRedo,
  useRefreshShootData,
  useSaveGeneration,
  useUploadImage,
  waitForBatch,
} from "../queries/studio";
import { useCredits } from "../queries/credits";
import { useReferences } from "../queries/references";
import {
  APERTURES,
  ASPECT_RATIOS,
  LENSES,
  LIGHTING,
  OUTPUT_SIZES,
  RETOUCH,
} from "../lib/options";
import { optionLine } from "../../api/ai/prompts";

type Analysis = {
  subject_type?: string;
  main_subject_description?: string;
  current_quality_issues?: string[];
  professional_style_recommendations?: string[];
  best_style_preset?: string;
  best_lens?: string;
  best_lighting?: string;
  best_aperture_feel?: string;
  best_retouch_strength?: string;
  best_aspect_ratio?: string;
};

type GenerationResult = {
  id: string;
  outputUrl: string;
  sourceUrl: string | null;
  watermarkedAssetId: string | null;
  variationIndex: number;
  qualityScore: number | null;
  qualityReportJson: string | null;
  saved: boolean;
  lens: string | null;
  aperture: string | null;
  lighting: string | null;
  stylePreset: string | null;
};

function shortOption(list: { value: string; label: string }[], value: string | null) {
  if (!value || value === "Auto") return null;
  return list.find((o) => o.value === value)?.label ?? value;
}

function parseChanges(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const report = JSON.parse(json) as { changes_made?: unknown };
    if (!Array.isArray(report.changes_made)) return [];
    return report.changes_made.filter((c): c is string => typeof c === "string").slice(0, 6);
  } catch {
    return [];
  }
}

const GEN_STEPS = [
  "Analyzing image",
  "Building photo direction",
  "Generating 2 outputs",
  "Applying AI. LENS watermark",
  "Checking quality",
];

const TOUR_STEPS: TourStep[] = [
  {
    target: "upload",
    title: "Add your photo",
    body: "Tap the plus to upload a JPG, PNG or WebP. The AI photographer reads it and suggests the best style, lens and light.",
  },
  {
    target: "prompt",
    title: "Or describe the shot",
    body: "You can also start from words alone. Type what you want and the studio builds the photo from scratch.",
  },
  {
    target: "options",
    title: "Dial in the look",
    body: "Lens, lighting, blur, ratio, size, retouch and reference. Each chip opens a visual picker so you choose by look, not jargon.",
  },
  {
    target: "preset",
    title: "Pick a style",
    body: "Choose from 16 professional styles. The thumbnail shows the exact look you will get.",
  },
  {
    target: "generate",
    title: "Shoot",
    body: "Every shoot returns 2 photos and uses 2 credits. You start with 10, enough for 5 shoots.",
  },
];

type PanelKey =
  | "preset"
  | "lens"
  | "lighting"
  | "aperture"
  | "ratio"
  | "size"
  | "retouch"
  | "reference"
  | "package";

const REF_CATEGORIES = ["All", "Portrait", "Studio", "Fashion", "Cinematic"];

const EMPTY_FAN = [
  { src: "/refs/ref-golden-hour.webp", rot: -8, y: 10 },
  { src: "/refs/ref-studio-headshot.webp", rot: -2, y: 0 },
  { src: "/refs/ref-cinematic-teal.webp", rot: 4, y: 4 },
  { src: "/refs/ref-fashion-red.webp", rot: 10, y: 14 },
];

function RatioBox({ ratio }: { ratio: number | null }) {
  if (ratio == null) return <Maximize2 className="size-5 text-[#A0A39E]" />;
  const max = 42;
  const w = ratio >= 1 ? max : Math.round(max * ratio);
  const h = ratio >= 1 ? Math.round(max / ratio) : max;
  return (
    <div
      className="rounded-[3px] border-2 border-[#A0A39E] transition-colors group-hover:border-[#F4F5F3]"
      style={{ width: w, height: h }}
    />
  );
}

const RETOUCH_ICONS: Record<string, LucideIcon> = {
  None: Ban,
  Natural: Leaf,
  Polished: Sparkles,
  Commercial: Wand2,
};

const AUTO = "Auto";

type PackageKey = "style" | "lens" | "lighting" | "aperture" | "retouch";

const PKG_PANEL: Record<PackageKey, PanelKey> = {
  style: "preset",
  lens: "lens",
  lighting: "lighting",
  aperture: "aperture",
  retouch: "retouch",
};

function autoCard(hint: string) {
  return {
    value: AUTO,
    label: "Auto",
    hint,
    visual: <Wand2 className="size-6 text-[#A0A39E]" />,
  };
}

function ComposerChip({
  icon: Icon,
  name,
  current,
  open,
  suggested,
  onClick,
}: {
  icon: LucideIcon;
  name: string;
  current: string;
  open: boolean;
  suggested?: boolean;
  onClick: () => void;
}) {
  return (
    <button className="composer-chip shrink-0" data-open={open} onClick={onClick}>
      <Icon className="size-4 shrink-0" />
      <span>
        <span className="chip-key inline-flex items-center gap-1.5">
          {name}
          {suggested && (
            <span
              className="size-1.5 rounded-full bg-[#D9FF3F]"
              title="Suggested pick available"
            />
          )}
        </span>
        <span className="block text-[12px] font-medium leading-tight">{current}</span>
      </span>
    </button>
  );
}

export default function StudioPage() {
  const [, navigate] = useLocation();
  const searchParams = useSearchParams()[0];
  const projectId = searchParams.get("project") ?? "";

  const createProject = useCreateProject();
  const project = useProject(projectId);
  const presets = usePresets();
  const uploadImage = useUploadImage();
  const analyze = useAnalyze();
  const enhance = useEnhance();
  const generate = useGenerate();
  const redo = useRedo();
  const [redoTarget, setRedoTarget] = useState<string | null>(null);
  const [redoChanges, setRedoChanges] = useState("");
  const refresh = useRefreshShootData();
  const saveGen = useSaveGeneration();
  const credits = useCredits();

  // Controls
  const [prompt, setPrompt] = useState("");
  const [stylePreset, setStylePreset] = useState(AUTO);
  const [lens, setLens] = useState(AUTO);
  const [lighting, setLighting] = useState(AUTO);
  const [aperture, setAperture] = useState(AUTO);
  const [retouch, setRetouch] = useState(AUTO);
  const [aspectRatio, setAspectRatio] = useState("Original");
  const [outputSize, setOutputSize] = useState("HD");

  // Prompt package
  const [packageEdits, setPackageEdits] = useState<Partial<Record<PackageKey, string>>>({});
  const [editingLine, setEditingLine] = useState<PackageKey | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [compiling, setCompiling] = useState(false);

  // Source
  const [sourceAssetId, setSourceAssetId] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [promptSug, setPromptSug] = useState<PromptSuggestions | null>(null);

  // Reference
  const [refCategory, setRefCategory] = useState("All");
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const references = useReferences({
    category: refCategory === "All" ? undefined : refCategory,
  });

  // UI
  const [openPanel, setOpenPanel] = useState<PanelKey | null>(null);
  const [tourToken, setTourToken] = useState(0);

  // Results
  const [shooting, setShooting] = useState(false);
  const [results, setResults] = useState<GenerationResult[]>([]);
  const [comparePair, setComparePair] = useState<{ before: string; after: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [genStep, setGenStep] = useState(-1);
  const stepTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const refFileInput = useRef<HTMLInputElement>(null);

  // Ensure a project exists
  useEffect(() => {
    if (!projectId && !createProject.isPending) {
      createProject.mutate(
        { title: "Untitled shoot", mode: "upload" },
        { onSuccess: (p) => navigate(`/studio?project=${p.id}`, { replace: true }) },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const busy = shooting || generate.isPending || redo.isPending;

  const hasSource = sourceAssetId != null;

  const settingValue = (kind: PackageKey) =>
    kind === "style"
      ? stylePreset
      : kind === "lens"
        ? lens
        : kind === "lighting"
          ? lighting
          : kind === "aperture"
            ? aperture
            : retouch;

  const pkgLine = (kind: PackageKey) =>
    packageEdits[kind] ?? optionLine(kind, settingValue(kind), hasSource);

  const editCount = Object.keys(packageEdits).length;

  const flashSetting = (kind: PackageKey | "ratio" | "size", value: string) => {
    if (kind === "ratio" || kind === "size") {
      setFlash(`${kind === "ratio" ? "Aspect ratio" : "Output size"}: ${value}`);
    } else {
      setPackageEdits((edits) => {
        if (edits[kind] == null) return edits;
        const next = { ...edits };
        delete next[kind];
        return next;
      });
      setFlash(optionLine(kind, value, hasSource));
    }
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2600);
  };

  useEffect(() => {
    if (busy) {
      setGenStep(0);
      let step = 0;
      stepTimer.current = setInterval(() => {
        step = Math.min(step + 1, GEN_STEPS.length - 1);
        setGenStep(step);
      }, 14000);
    } else {
      if (stepTimer.current) clearInterval(stepTimer.current);
      setGenStep(-1);
    }
    return () => {
      if (stepTimer.current) clearInterval(stepTimer.current);
    };
  }, [busy]);

  const applySuggestions = (a: Analysis) => {
    setPackageEdits({});
    if (a.best_style_preset && presets.data?.some((p) => p.name === a.best_style_preset)) {
      setStylePreset(a.best_style_preset);
    }
    if (a.best_lens && LENSES.some((o) => o.value === a.best_lens)) setLens(a.best_lens);
    if (a.best_lighting && LIGHTING.some((o) => o.value === a.best_lighting)) {
      setLighting(a.best_lighting);
    }
    if (a.best_aperture_feel && APERTURES.some((o) => o.value === a.best_aperture_feel)) {
      setAperture(a.best_aperture_feel);
    }
    if (a.best_retouch_strength && RETOUCH.some((o) => o.value === a.best_retouch_strength)) {
      setRetouch(a.best_retouch_strength);
    }
    if (a.best_aspect_ratio && ASPECT_RATIOS.some((o) => o.value === a.best_aspect_ratio)) {
      setAspectRatio(a.best_aspect_ratio);
    }
  };

  const onUpload = async (file: File) => {
    setError(null);
    try {
      const asset = await uploadImage.mutateAsync({ file, projectId, type: "original" });
      setSourceAssetId(asset.id);
      setSourceUrl(asset.url);
      setResults([]);
      setAnalysis(null);
      analyze.mutate(
        { assetId: asset.id },
        {
          onSuccess: (a) => {
            setAnalysis(a as Analysis);
            applySuggestions(a as Analysis);
          },
        },
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    }
  };

  const onUploadReference = async (file: File) => {
    setError(null);
    try {
      const asset = await uploadImage.mutateAsync({ file, projectId, type: "reference" });
      const { client } = await import("../lib/api");
      const ref = await client.references.uploadUserReference({
        storageKey: asset.storageKey,
        title: file.name.replace(/\.[^.]+$/, "").slice(0, 100) || "My reference",
        category: "Portrait",
      });
      setReferenceId(ref.id);
      references.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reference upload failed");
    }
  };

  const runEnhance = () => {
    if (!prompt.trim() || enhance.isPending) return;
    setError(null);
    const refTitle = referenceId
      ? ((references.data ?? []).find((r) => r.id === referenceId)?.title ?? null)
      : null;
    enhance.mutate(
      {
        prompt: prompt.trim(),
        referenceName: refTitle,
        hasSource: sourceAssetId != null,
        candidates: {
          presets: (presets.data ?? []).map((p) => p.name),
          lenses: LENSES.map((o) => o.value),
          lightings: LIGHTING.map((o) => o.value),
          apertures: APERTURES.map((o) => o.value),
          ratios: ASPECT_RATIOS.map((o) => o.value),
          retouches: RETOUCH.map((o) => o.value),
        },
      },
      {
        onSuccess: (r) => {
          setPrompt(r.prompt);
          setPromptSug(r as PromptSuggestions);
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const run = async () => {
    setError(null);
    if (!sourceAssetId && !prompt.trim()) {
      setError("Upload an image or write a prompt to start");
      return;
    }
    setOpenPanel(null);
    setCompiling(true);
    await new Promise((r) => setTimeout(r, 1400));
    setCompiling(false);
    setShooting(true);
    try {
      const { batchId } = await generate.mutateAsync({
        projectId,
        sourceAssetId,
        userPrompt: prompt,
        referenceImageId: referenceId,
        analysisJson: analysis ? JSON.stringify(analysis) : null,
        settings: {
          stylePreset,
          lens,
          lighting,
          aperture,
          retouchStrength: retouch,
          aspectRatio,
          outputSize,
        },
        packageLines: editCount > 0 ? packageEdits : null,
      });
      const gens = await waitForBatch(batchId);
      setResults(gens as unknown as GenerationResult[]);
      setComparePair(null);
    } catch (e) {
      setError(shootErrorMessage(e));
    } finally {
      setShooting(false);
      refresh();
    }
  };

  const redoRun = async (generationId: string, fixArtifacts: boolean, changes?: string) => {
    setError(null);
    setRedoTarget(null);
    setShooting(true);
    try {
      const { batchId } = await redo.mutateAsync({
        generationId,
        fixArtifacts,
        changes: changes?.trim() ? changes.trim() : null,
      });
      const gens = await waitForBatch(batchId);
      setResults(gens as unknown as GenerationResult[]);
      setComparePair(null);
    } catch (e) {
      setError(shootErrorMessage(e));
    } finally {
      setShooting(false);
      refresh();
    }
  };

  const history = useMemo(
    () => (project.data?.generations ?? []).filter((g) => g.status === "completed").slice(0, 12),
    [project.data],
  );

  const currentPreset = presets.data?.find((p) => p.name === stylePreset);
  const outOfCredits =
    credits.data != null && credits.data.left < credits.data.perShoot;

  const togglePanel = (key: PanelKey) => setOpenPanel((p) => (p === key ? null : key));

  const currentLabel = (items: { value: string; label: string }[], value: string) =>
    items.find((i) => i.value === value)?.label ?? value;

  const selectedRef = referenceId
    ? (references.data ?? []).find((r) => r.id === referenceId)
    : null;

  const packageRows: { key: PackageKey; name: string; value: string; valueLabel: string }[] = [
    { key: "style", name: "Style", value: stylePreset, valueLabel: stylePreset },
    { key: "lens", name: "Lens", value: lens, valueLabel: currentLabel(LENSES, lens) },
    {
      key: "lighting",
      name: "Lighting",
      value: lighting,
      valueLabel: currentLabel(LIGHTING, lighting),
    },
    {
      key: "aperture",
      name: "Depth",
      value: aperture,
      valueLabel: currentLabel(APERTURES, aperture),
    },
    { key: "retouch", name: "Retouch", value: retouch, valueLabel: currentLabel(RETOUCH, retouch) },
  ];

  return (
    <Shell>
      <Tour steps={TOUR_STEPS} runToken={tourToken} />

      <div className="pb-56">
        {/* CANVAS */}
        <section className="min-h-[58vh] flex flex-col justify-center">
          {compiling ? (
            <div className="glass rounded-2xl p-8 sm:p-10 max-w-2xl w-full mx-auto min-h-[52vh] flex flex-col justify-center">
              <p className="micro">Prompt package</p>
              <p className="mt-1.5 text-sm text-[#A0A39E]">
                Converting your choices into a technical brief
              </p>
              <div className="mt-6 space-y-3">
                {prompt.trim() !== "" && (
                  <div className="pkg-reveal flex gap-3" style={{ animationDelay: "0ms" }}>
                    <span className="micro w-[76px] shrink-0 pt-0.5">Prompt</span>
                    <span className="pkg-shimmer text-[13px] leading-relaxed line-clamp-2">
                      {prompt.trim()}
                    </span>
                  </div>
                )}
                {packageRows.map((row, i) => (
                  <div
                    key={row.key}
                    className="pkg-reveal flex gap-3"
                    style={{ animationDelay: `${(i + 1) * 140}ms` }}
                  >
                    <span className="micro w-[76px] shrink-0 pt-0.5">{row.name}</span>
                    <span className="pkg-shimmer text-[13px] leading-relaxed line-clamp-2">
                      {pkgLine(row.key)}
                    </span>
                  </div>
                ))}
                <div className="pkg-reveal flex gap-3" style={{ animationDelay: "840ms" }}>
                  <span className="micro w-[76px] shrink-0 pt-0.5">Frame</span>
                  <span className="pkg-shimmer text-[13px] leading-relaxed line-clamp-2">
                    {`Aspect ratio ${aspectRatio}. Output size ${outputSize}.${
                      selectedRef ? ` Style reference: ${selectedRef.title}.` : ""
                    }`}
                  </span>
                </div>
              </div>
            </div>
          ) : busy ? (
            <div className="glass rounded-2xl p-10 flex flex-col items-center justify-center min-h-[52vh]">
              <Loader2 className="size-7 animate-spin text-[#D9FF3F]" />
              <p className="mt-6 font-medium">Your photographer is working</p>
              <div className="mt-6 space-y-2.5 w-full max-w-xs">
                {GEN_STEPS.map((s, i) => (
                  <div key={s} className="flex items-center gap-3 text-sm">
                    {i < genStep ? (
                      <Check className="size-4 text-[#D9FF3F]" />
                    ) : i === genStep ? (
                      <span className="size-2 rounded-full bg-[#D9FF3F] pulse-dot mx-1" />
                    ) : (
                      <span className="size-2 rounded-full bg-white/20 mx-1" />
                    )}
                    <span className={i <= genStep ? "text-[#F4F5F3]" : "text-[#A0A39E]"}>
                      {s}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-[12px] text-[#A0A39E]">Usually takes about a minute</p>
            </div>
          ) : comparePair ? (
            <div className="glass rounded-2xl p-5 max-w-4xl w-full mx-auto">
              <div className="flex items-center justify-between mb-4">
                <p className="micro">Before and after</p>
                <button
                  className="btn-ghost px-3 py-1.5 text-[13px]"
                  onClick={() => setComparePair(null)}
                >
                  {results.length > 0 ? "Back to outputs" : "Close"}
                </button>
              </div>
              <BeforeAfter beforeUrl={comparePair.before} afterUrl={comparePair.after} />
            </div>
          ) : results.length > 0 ? (
            <div className="grid sm:grid-cols-2 gap-4 max-w-4xl w-full mx-auto">
              {results.map((g) => (
                <div key={g.id} className="glass rounded-2xl overflow-hidden">
                  <img src={g.outputUrl} alt={`Output ${g.variationIndex}`} className="w-full" />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="micro">Take {g.variationIndex}</span>
                      {g.qualityScore != null && (
                        <span
                          title="AI quality score out of 100"
                          className="text-[11px] font-mono px-2 py-0.5 rounded-full border border-[#D9FF3F]/30 text-[#D9FF3F] shrink-0"
                        >
                          Q {g.qualityScore}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                      {[
                        shortOption(LENSES, g.lens),
                        shortOption(APERTURES, g.aperture),
                        shortOption(LIGHTING, g.lighting),
                      ]
                        .filter(Boolean)
                        .map((spec) => (
                          <span
                            key={spec}
                            className="text-[11px] font-mono text-[#A0A39E] px-2 py-0.5 rounded-full border border-white/10"
                          >
                            {spec}
                          </span>
                        ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      {(["png", "jpg", "webp"] as const).map((fmt) => (
                        <a
                          key={fmt}
                          href={`/api/download/${g.watermarkedAssetId}?format=${fmt}`}
                          className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                        >
                          <Download className="size-3.5" />
                          {fmt.toUpperCase()}
                        </a>
                      ))}
                      {g.sourceUrl && (
                        <button
                          className="btn-ghost px-2.5 py-1.5 text-[12px]"
                          onClick={() =>
                            setComparePair({ before: g.sourceUrl!, after: g.outputUrl })
                          }
                        >
                          Compare
                        </button>
                      )}
                      <button
                        className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                        onClick={() => {
                          saveGen.mutate({ generationId: g.id, saved: !g.saved });
                          setResults((rs) =>
                            rs.map((r) => (r.id === g.id ? { ...r, saved: !r.saved } : r)),
                          );
                        }}
                      >
                        <Bookmark
                          className={`size-3.5 ${g.saved ? "fill-[#D9FF3F] text-[#D9FF3F]" : ""}`}
                        />
                        {g.saved ? "Saved" : "Save"}
                      </button>
                      <button
                        className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5"
                        onClick={() => redoRun(g.id, false)}
                      >
                        <RefreshCw className="size-3.5" />
                        Redo
                      </button>
                      <button
                        className={`btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5 ${redoTarget === g.id ? "text-[#D9FF3F]" : ""}`}
                        onClick={() => {
                          setRedoChanges("");
                          setRedoTarget(redoTarget === g.id ? null : g.id);
                        }}
                      >
                        <PenLine className="size-3.5" />
                        Redo with changes
                      </button>
                      {g.qualityScore != null && g.qualityScore < 80 && (
                        <button
                          className="btn-ghost px-2.5 py-1.5 text-[12px] flex items-center gap-1.5 text-[#D9FF3F]"
                          onClick={() => redoRun(g.id, true)}
                        >
                          <Wand2 className="size-3.5" />
                          Fix artifacts
                        </button>
                      )}
                    </div>
                    {redoTarget === g.id && (
                      <div className="mt-4 border-t border-white/10 pt-3.5">
                        <p className="micro mb-2.5">Redo with changes</p>
                        <textarea
                          aria-label="Describe the changes for this redo"
                          value={redoChanges}
                          onChange={(e) => setRedoChanges(e.target.value)}
                          maxLength={600}
                          rows={2}
                          placeholder="Describe what to change. Everything else stays the same."
                          className="w-full resize-none rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-[13px] leading-relaxed text-white placeholder:text-[#6E716B] focus:outline-none focus:border-[#D9FF3F]/50"
                        />
                        <div className="mt-2.5 flex items-center gap-2">
                          <button
                            className="rounded-lg bg-[#D9FF3F] text-black px-3.5 py-1.5 text-[12px] font-semibold disabled:opacity-40"
                            disabled={busy || !redoChanges.trim()}
                            onClick={() => redoRun(g.id, false, redoChanges)}
                          >
                            Redo with these changes
                          </button>
                          <button
                            className="btn-ghost px-2.5 py-1.5 text-[12px]"
                            onClick={() => setRedoTarget(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {parseChanges(g.qualityReportJson).length > 0 && (
                      <div className="mt-4 border-t border-white/10 pt-3.5">
                        <p className="micro mb-2.5">What changed</p>
                        <ul className="space-y-1.5">
                          {parseChanges(g.qualityReportJson).map((c) => (
                            <li
                              key={c}
                              className="text-[12px] text-[#A0A39E] leading-relaxed flex gap-2"
                            >
                              <span className="text-[#D9FF3F] shrink-0">+</span>
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : sourceUrl ? (
            <div className="glass rounded-2xl p-5 max-w-2xl w-full mx-auto">
              <p className="micro mb-4">Source</p>
              <img
                src={sourceUrl}
                alt="Source"
                className="rounded-lg w-full max-h-[56vh] object-contain"
              />
              {analyze.isPending && (
                <p className="mt-4 text-sm text-[#A0A39E] flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" />
                  Analyzing your image
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center text-center py-10 fade-up">
              <div className="flex items-end justify-center mb-10">
                {EMPTY_FAN.map((f, i) => (
                  <img
                    key={f.src}
                    src={f.src}
                    alt="Style example"
                    className="w-[92px] sm:w-[116px] aspect-square object-cover rounded-xl border border-white/15 shadow-2xl"
                    style={{
                      transform: `rotate(${f.rot}deg) translateY(${f.y}px)`,
                      marginLeft: i === 0 ? 0 : -18,
                      zIndex: i === 1 ? 4 : i,
                    }}
                  />
                ))}
              </div>
              <h1 className="display text-4xl sm:text-6xl max-w-3xl">
                Start creating with <span className="text-[#D9FF3F]">AI Lens</span>
              </h1>
              <p className="mt-5 text-sm sm:text-[15px] text-[#A0A39E] max-w-md">
                Upload a photo or describe the shot below.
              </p>
              <button
                className="btn-ghost mt-7 px-5 py-2.5 text-[13px]"
                onClick={() => setTourToken((t) => t + 1)}
              >
                Take the tour
              </button>
            </div>
          )}
        </section>

        {/* NOTES + HISTORY */}
        {(analysis || analyze.isPending || history.length > 0) && (
          <div className="grid md:grid-cols-2 gap-4 mt-8 max-w-4xl mx-auto">
            <div className="glass rounded-2xl p-5">
              <p className="micro mb-3">Photographer notes</p>
              {analyze.isPending ? (
                <p className="text-sm text-[#A0A39E] flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" />
                  Reading the image
                </p>
              ) : analysis ? (
                <div className="space-y-3 text-sm">
                  {analysis.subject_type && (
                    <p>
                      <span className="text-[#A0A39E]">Subject: </span>
                      {analysis.subject_type}
                    </p>
                  )}
                  {analysis.main_subject_description && (
                    <p className="text-[#A0A39E] text-[13px] leading-relaxed">
                      {analysis.main_subject_description}
                    </p>
                  )}
                  {(analysis.current_quality_issues?.length ?? 0) > 0 && (
                    <div>
                      <p className="micro mb-1.5">Issues found</p>
                      <ul className="space-y-1 text-[13px] text-[#A0A39E]">
                        {analysis.current_quality_issues!.slice(0, 4).map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(analysis.professional_style_recommendations?.length ?? 0) > 0 && (
                    <div>
                      <p className="micro mb-1.5">Recommendations</p>
                      <ul className="space-y-1 text-[13px] text-[#A0A39E]">
                        {analysis.professional_style_recommendations!.slice(0, 4).map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    className="btn-ghost w-full py-2 text-[13px]"
                    onClick={() => applySuggestions(analysis)}
                  >
                    Apply suggested settings
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[#A0A39E]">
                  Upload an image and the AI photographer will suggest the best style, lens and
                  light.
                </p>
              )}
            </div>

            <div className="glass rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="micro">Session history</p>
                {projectId && (
                  <Link
                    to={`/projects/${projectId}`}
                    className="text-[12px] text-[#D9FF3F] hover:underline"
                  >
                    Open project
                  </Link>
                )}
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-[#A0A39E]">Generations will appear here.</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {history.map((g) => {
                    const asset = project.data?.assets.find(
                      (a) => a.id === g.watermarkedAssetId,
                    );
                    if (!asset) return null;
                    const source = g.sourceAssetId
                      ? project.data?.assets.find((a) => a.id === g.sourceAssetId)
                      : null;
                    return (
                      <button
                        key={g.id}
                        disabled={!source}
                        title={source ? "Compare with the original" : undefined}
                        onClick={() => {
                          if (source) {
                            setComparePair({ before: source.url, after: asset.url });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }
                        }}
                        className={source ? "group cursor-pointer" : "cursor-default"}
                      >
                        <img
                          src={asset.url}
                          alt="Previous output"
                          className="aspect-square w-full object-cover rounded-lg border border-white/10 transition-colors group-hover:border-[rgba(217,255,63,0.5)]"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM COMPOSER */}
      <div className="fixed bottom-0 inset-x-0 z-40 px-4 pb-4 pointer-events-none">
        <div className="mx-auto max-w-[1100px] pointer-events-auto">
          {error && (
            <div className="composer mb-3 px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-sm text-[#FF4D4D]">{error}</p>
              <button
                className="text-[#A0A39E] hover:text-[#F4F5F3]"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          {openPanel && (
            <div className="option-panel composer mb-3 p-4 max-h-[46vh] overflow-y-auto">
              {openPanel === "preset" && (
                <OptionCarousel
                  label="Style preset"
                  items={[
                    autoCard("Photographer picks the style"),
                    ...(presets.data ?? []).map((p) => ({
                      value: p.name,
                      label: p.name,
                      hint: p.category,
                      thumb: p.previewImageUrl,
                    })),
                  ]}
                  value={stylePreset}
                  onChange={(v) => {
                    const nv = v === stylePreset ? AUTO : v;
                    setStylePreset(nv);
                    flashSetting("style", nv);
                  }}
                  suggested={analysis?.best_style_preset}
                  cardWidth={132}
                />
              )}
              {openPanel === "lens" && (
                <OptionCarousel
                  label="Lens"
                  items={[autoCard("Photographer picks the lens"), ...LENSES]}
                  value={lens}
                  onChange={(v) => {
                    const nv = v === lens ? AUTO : v;
                    setLens(nv);
                    flashSetting("lens", nv);
                  }}
                  suggested={analysis?.best_lens}
                />
              )}
              {openPanel === "lighting" && (
                <OptionCarousel
                  label="Lighting"
                  items={[autoCard("Photographer picks the light"), ...LIGHTING]}
                  value={lighting}
                  onChange={(v) => {
                    const nv = v === lighting ? AUTO : v;
                    setLighting(nv);
                    flashSetting("lighting", nv);
                  }}
                  suggested={promptSug?.lighting ?? analysis?.best_lighting}
                />
              )}
              {openPanel === "aperture" && (
                <OptionCarousel
                  label="Background blur"
                  items={[autoCard("Photographer picks the depth"), ...APERTURES]}
                  value={aperture}
                  onChange={(v) => {
                    const nv = v === aperture ? AUTO : v;
                    setAperture(nv);
                    flashSetting("aperture", nv);
                  }}
                  suggested={analysis?.best_aperture_feel}
                />
              )}
              {openPanel === "ratio" && (
                <OptionCarousel
                  label="Aspect ratio"
                  items={ASPECT_RATIOS.map((o) => ({
                    value: o.value,
                    label: o.label,
                    hint: o.hint,
                    visual: <RatioBox ratio={o.ratio} />,
                  }))}
                  value={aspectRatio}
                  onChange={(v) => {
                    setAspectRatio(v);
                    flashSetting("ratio", v);
                  }}
                  suggested={analysis?.best_aspect_ratio}
                  cardWidth={96}
                />
              )}
              {openPanel === "size" && (
                <OptionCarousel
                  label="Output size"
                  items={OUTPUT_SIZES.map((o) => ({
                    value: o.value,
                    label: o.label,
                    hint: o.hint,
                    visual: (
                      <span className="font-mono text-[15px] text-[#F4F5F3]">{o.label}</span>
                    ),
                  }))}
                  value={outputSize}
                  onChange={(v) => {
                    setOutputSize(v);
                    flashSetting("size", v);
                  }}
                  cardWidth={96}
                />
              )}
              {openPanel === "retouch" && (
                <OptionCarousel
                  label="Retouch"
                  items={[
                    autoCard("Photographer picks the finish"),
                    ...RETOUCH.map((o) => {
                      const Icon = RETOUCH_ICONS[o.value] ?? Sparkles;
                      return {
                        value: o.value,
                        label: o.label,
                        hint: o.hint,
                        visual: <Icon className="size-6 text-[#A0A39E]" />,
                      };
                    }),
                  ]}
                  value={retouch}
                  onChange={(v) => {
                    const nv = v === retouch ? AUTO : v;
                    setRetouch(nv);
                    flashSetting("retouch", nv);
                  }}
                  suggested={analysis?.best_retouch_strength}
                  cardWidth={96}
                />
              )}
              {openPanel === "package" && (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="micro">Prompt package</p>
                    <p className="text-[11px] text-[#A0A39E] text-right">
                      Sent as is when you press Generate. Click any line to edit it.
                    </p>
                  </div>

                  <div className="flex gap-3 border-t border-white/[0.07] pt-3">
                    <span className="micro w-[86px] shrink-0 pt-1">Prompt</span>
                    <textarea
                      aria-label="Prompt"
                      className="flex-1 min-w-0 bg-transparent outline-none text-[13px] leading-relaxed text-[#F4F5F3] placeholder:text-[rgba(160,163,158,0.6)] resize-none rounded-lg border border-transparent focus:border-white/15 focus:bg-white/[0.03] px-2 py-1"
                      rows={2}
                      maxLength={2000}
                      placeholder="No prompt yet. Type one in the composer or here."
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                  </div>

                  {packageRows.map((row) => {
                    const custom = packageEdits[row.key] != null;
                    const line = pkgLine(row.key);
                    return (
                      <div key={row.key} className="flex gap-3 border-t border-white/[0.07] pt-3">
                        <button
                          className="w-[86px] shrink-0 text-left group"
                          title={`Open the ${row.name} picker`}
                          onClick={() => setOpenPanel(PKG_PANEL[row.key])}
                        >
                          <span className="micro block group-hover:text-[#F4F5F3]">
                            {row.name}
                          </span>
                          <span className="block text-[12px] font-medium text-[#D9FF3F] leading-tight mt-0.5 truncate">
                            {row.valueLabel}
                          </span>
                        </button>
                        <div className="flex-1 min-w-0">
                          {editingLine === row.key ? (
                            <textarea
                              aria-label={`Edit the ${row.name} line`}
                              autoFocus
                              className="w-full bg-white/[0.03] outline-none text-[13px] leading-relaxed text-[#F4F5F3] resize-none rounded-lg border border-white/15 px-2 py-1"
                              rows={3}
                              maxLength={600}
                              defaultValue={line}
                              onBlur={(e) => {
                                const next = e.target.value.trim();
                                setEditingLine(null);
                                setPackageEdits((edits) => {
                                  const clean = { ...edits };
                                  if (
                                    !next ||
                                    next === optionLine(row.key, row.value, hasSource)
                                  ) {
                                    delete clean[row.key];
                                  } else {
                                    clean[row.key] = next;
                                  }
                                  return clean;
                                });
                              }}
                            />
                          ) : (
                            <button
                              className="w-full text-left text-[13px] leading-relaxed text-[#A0A39E] hover:text-[#F4F5F3] transition-colors"
                              title="Click to edit this line"
                              onClick={() => setEditingLine(row.key)}
                            >
                              {line}
                            </button>
                          )}
                          {custom && editingLine !== row.key && (
                            <div className="mt-1.5 flex items-center gap-2">
                              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border border-[#D9FF3F]/40 text-[#D9FF3F]">
                                Custom
                              </span>
                              <button
                                className="text-[11px] text-[#A0A39E] hover:text-[#F4F5F3] underline underline-offset-2"
                                onClick={() =>
                                  setPackageEdits((edits) => {
                                    const clean = { ...edits };
                                    delete clean[row.key];
                                    return clean;
                                  })
                                }
                              >
                                Reset to setting
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {[
                    {
                      name: "Ratio",
                      valueLabel: currentLabel(ASPECT_RATIOS, aspectRatio),
                      line: `Aspect ratio: ${aspectRatio}`,
                      panel: "ratio" as PanelKey,
                    },
                    {
                      name: "Size",
                      valueLabel: currentLabel(OUTPUT_SIZES, outputSize),
                      line: `Output size: ${outputSize}`,
                      panel: "size" as PanelKey,
                    },
                    {
                      name: "Reference",
                      valueLabel: selectedRef ? selectedRef.title : "None",
                      line: selectedRef
                        ? `Style reference guides light, lens and mood only: ${selectedRef.title}`
                        : "No style reference selected",
                      panel: "reference" as PanelKey,
                    },
                  ].map((row) => (
                    <div key={row.name} className="flex gap-3 border-t border-white/[0.07] pt-3">
                      <button
                        className="w-[86px] shrink-0 text-left group"
                        title={`Open the ${row.name} picker`}
                        onClick={() => setOpenPanel(row.panel)}
                      >
                        <span className="micro block group-hover:text-[#F4F5F3]">{row.name}</span>
                        <span className="block text-[12px] font-medium text-[#D9FF3F] leading-tight mt-0.5 truncate">
                          {row.valueLabel}
                        </span>
                      </button>
                      <p className="flex-1 min-w-0 text-[13px] leading-relaxed text-[#A0A39E]">
                        {row.line}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {openPanel === "reference" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="micro">Reference</p>
                    <button
                      className="text-[12px] text-[#D9FF3F] hover:underline flex items-center gap-1"
                      onClick={() => refFileInput.current?.click()}
                    >
                      <ImagePlus className="size-3.5" />
                      Upload yours
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {REF_CATEGORIES.map((c) => (
                      <button
                        key={c}
                        className="chip !py-1 !px-2.5 !text-[11px]"
                        data-active={refCategory === c}
                        onClick={() => setRefCategory(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="carousel-row flex gap-2.5 overflow-x-auto snap-x pb-1">
                    <button
                      className={`snap-start shrink-0 w-[96px] text-left group ${referenceId ? "" : ""}`}
                      onClick={() => setReferenceId(null)}
                    >
                      <div
                        className={`aspect-square rounded-lg border flex items-center justify-center bg-white/[0.04] transition-all ${
                          referenceId == null
                            ? "border-[#D9FF3F] ring-2 ring-[rgba(217,255,63,0.35)]"
                            : "border-white/10 group-hover:border-white/30"
                        }`}
                      >
                        <Ban className="size-5 text-[#A0A39E]" />
                      </div>
                      <p
                        className={`mt-1.5 text-[12px] font-medium ${
                          referenceId == null ? "text-[#D9FF3F]" : "text-[#F4F5F3]"
                        }`}
                      >
                        None
                      </p>
                    </button>
                    {(references.data ?? []).map((r) => (
                      <button
                        key={r.id}
                        className="snap-start shrink-0 w-[96px] text-left group"
                        title={r.title}
                        onClick={() => setReferenceId(referenceId === r.id ? null : r.id)}
                      >
                        <div
                          className={`relative aspect-square rounded-lg overflow-hidden border transition-all ${
                            referenceId === r.id
                              ? "border-[#D9FF3F] ring-2 ring-[rgba(217,255,63,0.35)]"
                              : "border-white/10 group-hover:border-white/30"
                          }`}
                        >
                          {r.url ? (
                            <img
                              src={r.url}
                              alt={r.title}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-white/5" />
                          )}
                          {referenceId === r.id && (
                            <span className="absolute top-1.5 right-1.5 bg-[#D9FF3F] text-black rounded-full p-1">
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <p
                          className={`mt-1.5 text-[12px] font-medium truncate ${
                            referenceId === r.id ? "text-[#D9FF3F]" : "text-[#F4F5F3]"
                          }`}
                        >
                          {r.title}
                        </p>
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A0A39E]">
                    References guide light, lens and mood only. Your subject is never replaced.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="composer p-3">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUpload(f);
                e.target.value = "";
              }}
            />
            <input
              ref={refFileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadReference(f);
                e.target.value = "";
              }}
            />

            {flash && (
              <div className="flash-line mb-2.5 px-1 flex items-start gap-2 text-[12px] text-[#A0A39E]">
                <Wand2 className="size-3.5 shrink-0 mt-0.5 text-[#D9FF3F]" />
                <span className="line-clamp-1">{flash}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <div data-tour="upload" className="shrink-0">
                {sourceUrl ? (
                  <div className="relative">
                    <img
                      src={sourceUrl}
                      alt="Source"
                      className="size-10 rounded-xl object-cover border border-white/15"
                    />
                    <button
                      className="absolute -top-1.5 -right-1.5 bg-black/85 border border-white/20 rounded-full p-0.5 hover:text-[#FF4D4D]"
                      title="Remove image"
                      onClick={() => {
                        setSourceAssetId(null);
                        setSourceUrl(null);
                        setAnalysis(null);
                      }}
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    className="size-10 rounded-xl border border-dashed border-white/25 flex items-center justify-center text-[#A0A39E] hover:border-[rgba(217,255,63,0.6)] hover:text-[#F4F5F3] transition-colors"
                    title="Upload an image"
                    onClick={() => fileInput.current?.click()}
                    disabled={uploadImage.isPending}
                  >
                    {uploadImage.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-5" />
                    )}
                  </button>
                )}
              </div>

              <input
                data-tour="prompt"
                className="flex-1 min-w-0 bg-transparent outline-none text-[14px] placeholder:text-[rgba(160,163,158,0.6)] px-1"
                placeholder="Describe what you want to create..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !busy && !compiling) run();
                }}
                maxLength={2000}
              />

              <button
                className="btn-ghost shrink-0 px-3 py-2 text-[13px] flex items-center gap-1.5 disabled:opacity-40"
                onClick={runEnhance}
                disabled={enhance.isPending || !prompt.trim()}
                title="Rewrite the prompt and suggest settings"
              >
                {enhance.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Wand2 className="size-4" />
                )}
                <span className="hidden md:inline">Enhance</span>
              </button>

              <button
                data-tour="preset"
                data-open={openPanel === "preset"}
                className="composer-chip shrink-0 !p-1.5 !pr-3 max-sm:!hidden sm:flex"
                onClick={() => togglePanel("preset")}
              >
                {currentPreset?.previewImageUrl ? (
                  <img
                    src={currentPreset.previewImageUrl}
                    alt={stylePreset}
                    className="size-9 rounded-lg object-cover"
                  />
                ) : (
                  <span className="size-9 rounded-lg bg-white/10 flex items-center justify-center">
                    <Sparkles className="size-4" />
                  </span>
                )}
                <span className="text-left">
                  <span className="chip-key inline-flex items-center gap-1.5">
                    Style
                    {promptSug?.stylePreset != null && promptSug.stylePreset !== stylePreset && (
                      <span className="size-1.5 rounded-full bg-[#D9FF3F]" />
                    )}
                  </span>
                  <span className="block text-[12px] font-medium leading-tight max-w-[130px] truncate">
                    {stylePreset}
                  </span>
                </span>
              </button>

              <button
                data-tour="generate"
                className="btn-accent shrink-0 px-5 py-2.5 text-[14px] flex items-center gap-2"
                onClick={run}
                disabled={busy || compiling || uploadImage.isPending || !projectId || outOfCredits}
                title={
                  outOfCredits
                    ? "You are out of credits. Each shoot uses 2 credits and every account includes 10."
                    : undefined
                }
              >
                {compiling ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Composing
                  </>
                ) : busy ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Shooting
                  </>
                ) : (
                  <>
                    Generate <span aria-hidden>{"✶"}</span> 2
                  </>
                )}
              </button>
            </div>

            <div
              data-tour="options"
              className="carousel-row flex items-center gap-2 overflow-x-auto mt-2.5 pt-2.5 border-t border-white/[0.07]"
            >
              <button
                className="composer-chip shrink-0 sm:!hidden"
                data-open={openPanel === "preset"}
                onClick={() => togglePanel("preset")}
              >
                <Sparkles className="size-4 shrink-0" />
                <span>
                  <span className="chip-key inline-flex items-center gap-1.5">
                    Style
                    {promptSug?.stylePreset != null && promptSug.stylePreset !== stylePreset && (
                      <span className="size-1.5 rounded-full bg-[#D9FF3F]" />
                    )}
                  </span>
                  <span className="block text-[12px] font-medium leading-tight max-w-[110px] truncate">
                    {stylePreset}
                  </span>
                </span>
              </button>
              <ComposerChip
                icon={Layers}
                name="Package"
                current={
                  editCount > 0
                    ? `${editCount} custom ${editCount === 1 ? "line" : "lines"}`
                    : "Ready"
                }
                open={openPanel === "package"}
                onClick={() => togglePanel("package")}
              />
              <ComposerChip
                icon={Camera}
                name="Lens"
                current={currentLabel(LENSES, lens)}
                open={openPanel === "lens"}
                suggested={promptSug?.lens != null && promptSug.lens !== lens}
                onClick={() => togglePanel("lens")}
              />
              <ComposerChip
                icon={Sun}
                name="Lighting"
                current={currentLabel(LIGHTING, lighting)}
                open={openPanel === "lighting"}
                suggested={promptSug?.lighting != null && promptSug.lighting !== lighting}
                onClick={() => togglePanel("lighting")}
              />
              <ComposerChip
                icon={Aperture}
                name="Blur"
                current={currentLabel(APERTURES, aperture)}
                open={openPanel === "aperture"}
                suggested={promptSug?.aperture != null && promptSug.aperture !== aperture}
                onClick={() => togglePanel("aperture")}
              />
              <ComposerChip
                icon={RatioIcon}
                name="Ratio"
                current={currentLabel(ASPECT_RATIOS, aspectRatio)}
                open={openPanel === "ratio"}
                suggested={promptSug?.aspectRatio != null && promptSug.aspectRatio !== aspectRatio}
                onClick={() => togglePanel("ratio")}
              />
              <ComposerChip
                icon={Diamond}
                name="Size"
                current={currentLabel(OUTPUT_SIZES, outputSize)}
                open={openPanel === "size"}
                onClick={() => togglePanel("size")}
              />
              <ComposerChip
                icon={Paintbrush}
                name="Retouch"
                current={currentLabel(RETOUCH, retouch)}
                open={openPanel === "retouch"}
                suggested={
                  promptSug?.retouchStrength != null && promptSug.retouchStrength !== retouch
                }
                onClick={() => togglePanel("retouch")}
              />
              <ComposerChip
                icon={Images}
                name="Reference"
                current={selectedRef ? selectedRef.title : referenceId ? "Selected" : "None"}
                open={openPanel === "reference"}
                onClick={() => togglePanel("reference")}
              />
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
