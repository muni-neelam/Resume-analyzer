import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCheck,
  FileDown,
  FileText,
  FileType,
  UserRound,
  BriefcaseBusiness,
  GraduationCap,
  Code2,
  Award,
  Languages,
  Hash,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Type,
  Upload,
  Wand2,
  X,
} from "lucide-react";

import api from "../services/api";
import type {
  ResumeUploadResponse,
  ResumeAnalysisResponse,
  QualityAnalysisResponse,
  QualityReport as QualityReportType,
} from "../types/resume";
import QualityReport from "../components/QualityReport";
import ResumeImprovement from "../components/ResumeImprovement";
import ResumePDFGenerator from "../components/ResumePDFGenerator";
import JobMatchPage from "./JobMatchPage";

type ResumeResult = ResumeUploadResponse["data"];
type Stage = "idle" | "selected" | "uploading" | "processing" | "done";
type Screen = "dashboard" | "job-match";
type ResultTab = "extracted" | "analysis" | "quality" | "improvement" | "pdf";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

/* ---------- helpers ---------- */

const getExtension = (name: string) =>
  name.substring(name.lastIndexOf(".")).toLowerCase();

const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getErrorMessage = (err: unknown) => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const detail = (err as { response?: { data?: { detail?: unknown } } })
      .response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Unable to upload resume. Please try again.";
};

const validateFile = (file: File): string | null => {
  if (!ALLOWED_EXTENSIONS.includes(getExtension(file.name))) {
    return "Only PDF and DOCX files are allowed.";
  }
  if (file.size === 0) return "This file appears to be empty.";
  if (file.size > MAX_FILE_SIZE) return "File size must not exceed 5 MB.";
  return null;
};

/* ---------- small components ---------- */

const STEPS = ["Select file", "Upload", "Extract text"];

function StepIndicator({ stage }: { stage: Stage }) {
  const activeIndex =
    stage === "idle"
      ? 0
      : stage === "selected"
        ? 1
        : stage === "uploading"
          ? 1
          : stage === "processing"
            ? 2
            : 3;

  return (
    <ol className="mb-8 flex items-center justify-center gap-2 sm:gap-4">
      {STEPS.map((label, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition ${
                  done
                    ? "bg-green-600 text-white"
                    : active
                      ? "bg-blue-600 text-white ring-4 ring-blue-100"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span
                className={`hidden text-sm font-medium sm:inline ${
                  done || active ? "text-slate-800" : "text-slate-400"
                }`}
              >
                {label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <span
                className={`h-px w-6 sm:w-12 ${
                  done ? "bg-green-500" : "bg-slate-200"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FileType;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="rounded-lg bg-white p-2 shadow-sm">
        <Icon className="h-5 w-5 text-blue-600" />
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="truncate font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

/* ---------- main component ---------- */

export default function Dashboard() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResumeResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [qualityReport, setQualityReport] = useState<QualityReportType | null>(
    null,
  );
  const [qualityLoading, setQualityLoading] = useState(false);
  const [qualityError, setQualityError] = useState("");

  const [analysis, setAnalysis] = useState<
    ResumeAnalysisResponse["data"]["resume_information"] | null
  >(null);
  const [activeScreen, setActiveScreen] = useState<Screen>("dashboard");
  const [activeTab, setActiveTab] = useState<ResultTab>("extracted");
  const [preparingJobMatch, setPreparingJobMatch] = useState(false);
  const [preparingImprovement, setPreparingImprovement] = useState(false);
  const [preparingPdf, setPreparingPdf] = useState(false);

  const busy = stage === "uploading" || stage === "processing";

  /* ----- file selection ----- */

  const clearInput = () => {
    if (inputRef.current) inputRef.current.value = "";
  };

  const selectFile = (file: File | undefined) => {
    if (!file || busy) return;

    setError("");
    setResult(null);
    setAnalysis(null);
    setQuery("");

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      setStage("idle");
      clearInput();
      return;
    }

    setSelectedFile(file);
    setStage("selected");
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    selectFile(event.target.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!busy) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  const handleDropzoneKey = (event: KeyboardEvent<HTMLLabelElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  const handleAnalyze = async () => {
    if (!result || analyzing) return;

    setAnalyzing(true);
    setError("");
    setAnalysis(null);

    try {
      const response = await api.post<ResumeAnalysisResponse>(
        `/api/analysis/${result.resume_id}/extract`,
      );

      setAnalysis(response.data.data.resume_information);
      setActiveTab("analysis");
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: unknown } } }).response
              ?.data?.detail
          : null;

      setError(
        typeof message === "string"
          ? message
          : "AI analysis failed. Please check the backend and Groq API configuration, then try again.",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleQualityAnalysis = async () => {
    if (!result || qualityLoading) return;

    setQualityLoading(true);
    setQualityError("");
    setQualityReport(null);
    setActiveTab("quality");

    try {
      if (!analysis) {
        const extractRes = await api.post<ResumeAnalysisResponse>(
          `/api/analysis/${result.resume_id}/extract`,
        );
        setAnalysis(extractRes.data.data.resume_information);
      }

      const response = await api.post<QualityAnalysisResponse>(
        `/api/quality/${result.resume_id}`,
      );

      setQualityReport(response.data.data.quality_report);
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (
              err as {
                response?: {
                  data?: { detail?: string };
                };
              }
            ).response?.data?.detail
          : undefined;

      setQualityError(
        message || "Unable to analyze resume quality. Please try again.",
      );
    } finally {
      setQualityLoading(false);
    }
  };

  const handleOpenJobMatch = async () => {
    if (!result || preparingJobMatch) return;

    if (analysis) {
      setActiveScreen("job-match");
      return;
    }

    setPreparingJobMatch(true);
    setError("");

    try {
      const response = await api.post<ResumeAnalysisResponse>(
        `/api/analysis/${result.resume_id}/extract`,
      );
      setAnalysis(response.data.data.resume_information);
      setActiveScreen("job-match");
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: unknown } } }).response
              ?.data?.detail
          : null;

      setError(
        typeof message === "string"
          ? message
          : "Unable to prepare resume for job matching. Please try again.",
      );
    } finally {
      setPreparingJobMatch(false);
    }
  };

  const handleOpenImprovement = async () => {
    if (!result || preparingImprovement) return;

    if (analysis) {
      setActiveTab("improvement");
      return;
    }

    setPreparingImprovement(true);
    setError("");

    try {
      const response = await api.post<ResumeAnalysisResponse>(
        `/api/analysis/${result.resume_id}/extract`,
      );
      setAnalysis(response.data.data.resume_information);
      setActiveTab("improvement");
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: unknown } } }).response
              ?.data?.detail
          : null;

      setError(
        typeof message === "string"
          ? message
          : "Unable to prepare resume for AI improvement. Please try again.",
      );
    } finally {
      setPreparingImprovement(false);
    }
  };

  const handleOpenPdf = async () => {
    if (!result || preparingPdf) return;

    if (analysis) {
      setActiveTab("pdf");
      return;
    }

    setPreparingPdf(true);
    setError("");

    try {
      const response = await api.post<ResumeAnalysisResponse>(
        `/api/analysis/${result.resume_id}/extract`,
      );
      setAnalysis(response.data.data.resume_information);
      setActiveTab("pdf");
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: unknown } } }).response
              ?.data?.detail
          : null;

      setError(
        typeof message === "string"
          ? message
          : "Unable to prepare resume for PDF generation. Please try again.",
      );
    } finally {
      setPreparingPdf(false);
    }
  };

  /* ----- upload ----- */

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedFile) {
      setError("Please select a resume first.");
      return;
    }

    setStage("uploading");
    setError("");
    setResult(null);
    setAnalysis(null);
    setQualityReport(null);
    setActiveTab("extracted");
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await api.post<ResumeUploadResponse>(
        "/api/resumes/upload",
        formData,
        {
          onUploadProgress: (progressEvent) => {
            if (!progressEvent.total) return;
            const percentage = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total,
            );
            setProgress(percentage);
            // Upload finished; the server is now extracting text.
            if (percentage >= 100) setStage("processing");
          },
        },
      );

      setResult(response.data.data);
      setStage("done");
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      setStage("selected");
    }
  };

  const resetUpload = () => {
    setSelectedFile(null);
    setResult(null);
    setAnalysis(null);
    setQualityReport(null);
    setQualityError("");
    setError("");
    setProgress(0);
    setQuery("");
    setStage("idle");
    setActiveScreen("dashboard");
    setActiveTab("extracted");
    setPreparingJobMatch(false);
    setPreparingImprovement(false);
    setPreparingPdf(false);
    clearInput();
  };

  /* ----- derived result data ----- */

  const stats = useMemo(() => {
    if (!result) return null;
    const text = result.extracted_text ?? "";
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text.split(/\n/).filter((line) => line.trim()).length;
    const readMinutes = Math.max(1, Math.round(words / 200));
    return { words, lines, readMinutes };
  }, [result]);

  const { highlighted, matchCount } = useMemo(() => {
    const text = result?.extracted_text ?? "";
    const trimmed = query.trim();
    if (!trimmed) return { highlighted: text, matchCount: 0 };

    const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
    const parts = text.split(regex);
    let count = 0;

    const nodes = parts.map((part, index) => {
      if (part.toLowerCase() === trimmed.toLowerCase()) {
        count += 1;
        return (
          <mark
            key={index}
            className="rounded bg-yellow-200 px-0.5 text-slate-900"
          >
            {part}
          </mark>
        );
      }
      return part;
    });

    return { highlighted: nodes, matchCount: count };
  }, [result, query]);

  /* ----- result actions ----- */

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.extracted_text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  const handleDownload = () => {
    if (!result || !selectedFile) return;
    const blob = new Blob([result.extracted_text], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedFile.name.replace(/\.[^.]+$/, "")}_extracted.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const fileExt = selectedFile ? getExtension(selectedFile.name) : "";
  const fileAccent =
    fileExt === ".pdf" ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600";

  /* ---------- render ---------- */

  return (
    <>
      {activeScreen === "job-match" && result?.resume_id && (
        <JobMatchPage
          resumeId={result.resume_id}
          fileName={selectedFile?.name}
          onBack={() => setActiveScreen("dashboard")}
        />
      )}

      <div
        className={`min-h-screen bg-linear-to-b from-slate-50 to-slate-100 p-4 sm:p-6 md:p-10 ${
          activeScreen === "job-match" ? "hidden" : ""
        }`}
      >
        <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 p-3 shadow-lg shadow-blue-600/20">
              <Sparkles className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Resume Analyzer
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Analyze your resume with AI-powered insights.
              </p>
            </div>
          </div>

          {stage === "done" && (
            <button
              type="button"
              onClick={resetUpload}
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              New upload
            </button>
          )}
        </header>

        {/* Upload Section (hidden once a result is shown) */}
        {stage !== "done" && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/50 md:p-10">
            <div className="mb-6 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Career Toolkit
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Upload Your Resume
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
                Extract structured details, score your resume quality, match
                against job descriptions, rewrite sections, and export a
                formatted PDF.
              </p>
            </div>

            <StepIndicator stage={stage} />

            <form onSubmit={handleUpload}>
              {/* Dropzone */}
              <label
                htmlFor="resume"
                tabIndex={0}
                onKeyDown={handleDropzoneKey}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                aria-disabled={busy}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 ${
                  busy
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
                    : isDragging
                      ? "scale-[1.01] cursor-copy border-blue-500 bg-blue-50"
                      : "cursor-pointer border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50"
                }`}
              >
                <div
                  className={`mb-4 rounded-full p-4 transition ${
                    isDragging ? "bg-blue-600" : "bg-blue-100"
                  }`}
                >
                  <Upload
                    className={`h-8 w-8 ${
                      isDragging ? "text-white" : "text-blue-600"
                    }`}
                  />
                </div>

                <h3 className="font-semibold text-slate-800">
                  {isDragging
                    ? "Drop your resume here"
                    : "Drag & drop or click to upload"}
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Supported formats: PDF, DOCX
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Maximum file size: 5 MB
                </p>

                <input
                  ref={inputRef}
                  id="resume"
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  disabled={busy}
                  onChange={handleFileChange}
                />
              </label>

              {/* Selected File */}
              {selectedFile && (
                <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`rounded-lg p-2 ${fileAccent}`}>
                      <FileText className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {fileExt.slice(1).toUpperCase()} ·{" "}
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={resetUpload}
                    disabled={busy}
                    aria-label="Remove selected file"
                    className="shrink-0 rounded-lg p-2 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <X className="h-5 w-5 text-slate-500" />
                  </button>
                </div>
              )}

              {/* Progress */}
              {busy && (
                <div className="mt-5" aria-live="polite">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">
                      {stage === "processing"
                        ? "Extracting text from your resume…"
                        : "Uploading resume…"}
                    </span>
                    <span className="font-medium text-slate-800">
                      {stage === "processing" ? "" : `${progress}%`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full bg-blue-600 transition-all ${
                        stage === "processing" ? "animate-pulse" : ""
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-3 rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span className="flex-1">{error}</span>
                  <button
                    type="button"
                    onClick={() => setError("")}
                    aria-label="Dismiss error"
                    className="rounded p-0.5 hover:bg-red-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={!selectedFile || busy}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {stage === "processing" ? "Extracting…" : "Uploading…"}
                  </>
                ) : (
                  <>
                    <Upload className="h-5 w-5" />
                    Upload & Extract Resume
                  </>
                )}
              </button>
            </form>
          </section>
        )}

        {/* Extraction Result */}
        {result && stats && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/50 md:p-8">
            {/* Result header */}
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-green-50 p-2.5">
                  <FileCheck className="h-7 w-7 text-green-600" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold text-slate-900">
                    Resume Processed Successfully
                  </h2>
                  <p className="flex items-center gap-1 truncate text-sm text-green-600">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{selectedFile?.name}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              <StatCard
                icon={FileType}
                label="File type"
                value={result.file_type}
              />
              <StatCard
                icon={Layers}
                label="Pages"
                value={result.page_count ?? "N/A"}
              />
              <StatCard
                icon={Hash}
                label="Characters"
                value={result.character_count.toLocaleString()}
              />
              <StatCard
                icon={Type}
                label="Words"
                value={stats.words.toLocaleString()}
              />
              <StatCard
                icon={Clock}
                label="Read time"
                value={`~${stats.readMinutes} min`}
              />
            </div>

            {/* Quick Actions */}
            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={
                  analyzing ||
                  preparingJobMatch ||
                  preparingImprovement ||
                  preparingPdf
                }
                className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-left transition hover:bg-indigo-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-lg bg-indigo-600 p-2 text-white shrink-0">
                    {analyzing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {analyzing
                        ? "Analyzing..."
                        : analysis
                          ? "Re-run AI Analysis"
                          : "AI Resume Analysis"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Extract structured profile
                    </p>
                  </div>
                </div>
                {analysis && !analyzing && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                )}
              </button>

              <button
                type="button"
                onClick={handleQualityAnalysis}
                disabled={qualityLoading || analyzing || preparingJobMatch}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-left transition hover:bg-emerald-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-lg bg-emerald-600 p-2 text-white shrink-0">
                    {qualityLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Award className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {qualityLoading
                        ? "Evaluating..."
                        : qualityReport
                          ? "Re-check Quality"
                          : "Quality Assessment"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Score &amp; improvements
                    </p>
                  </div>
                </div>
                {qualityReport && !qualityLoading && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenJobMatch}
                disabled={preparingJobMatch || analyzing || preparingImprovement}
                className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-left transition hover:bg-blue-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-lg bg-blue-600 p-2 text-white shrink-0">
                    {preparingJobMatch ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BriefcaseBusiness className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {preparingJobMatch
                        ? "Preparing..."
                        : "Job Matching Analysis"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Open separate screen
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenImprovement}
                disabled={preparingImprovement || analyzing || preparingJobMatch}
                className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-left transition hover:bg-violet-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-lg bg-violet-600 p-2 text-white shrink-0">
                    {preparingImprovement ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Wand2 className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {preparingImprovement
                        ? "Preparing..."
                        : "AI Improvement"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Rewrite &amp; polish sections
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenPdf}
                disabled={
                  preparingPdf ||
                  analyzing ||
                  preparingJobMatch ||
                  preparingImprovement
                }
                className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-left transition hover:bg-rose-100/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-lg bg-rose-600 p-2 text-white shrink-0">
                    {preparingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileDown className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {preparingPdf ? "Preparing..." : "Generate PDF"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      5 resume templates
                    </p>
                  </div>
                </div>
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* View Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Resume view sections"
              className="mb-6 flex flex-wrap gap-1.5 rounded-xl bg-slate-100/90 p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "extracted"}
                onClick={() => setActiveTab("extracted")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "extracted"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <FileText className="h-4 w-4" />
                Extracted Text
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "analysis"}
                onClick={() => setActiveTab("analysis")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "analysis"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                AI Analysis
                {analysis && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      activeTab === "analysis"
                        ? "bg-white/20 text-white"
                        : "bg-indigo-100 text-indigo-700"
                    }`}
                  >
                    Ready
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "quality"}
                onClick={() => setActiveTab("quality")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "quality"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Award className="h-4 w-4" />
                Quality Report
                {qualityReport && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      activeTab === "quality"
                        ? "bg-white/20 text-white"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {qualityReport.overall_score}/100
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "improvement"}
                onClick={() => setActiveTab("improvement")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "improvement"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Wand2 className="h-4 w-4" />
                Improve Resume
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "pdf"}
                onClick={() => setActiveTab("pdf")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "pdf"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <FileDown className="h-4 w-4" />
                Generate PDF
              </button>
            </div>

            {/* Tab 1: Extracted Text */}
            {activeTab === "extracted" && (
              <div>
                {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-800">
                Extracted Resume Content
              </h3>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <div className="relative flex-1 sm:w-64 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search in text…"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-16 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  {query.trim() && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                      {matchCount} found
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-green-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  .txt
                </button>
              </div>
            </div>

            {/* Extracted text */}
            <div className="max-h-[520px] overflow-y-auto whitespace-pre-wrap wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700">
              {result.extracted_text ? (
                highlighted
              ) : (
                <span className="italic text-slate-400">
                  No text could be extracted from this file.
                </span>
              )}
            </div>

            <p className="mt-2 text-right text-xs text-slate-400">
              {stats.lines.toLocaleString()} non-empty lines
            </p>
              </div>
            )}

            {/* Tab 2: AI Analysis Results */}
            {activeTab === "analysis" && (
              <div>
                {!analysis ? (
                  <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-8 text-center">
                    <Sparkles className="mx-auto h-10 w-10 text-indigo-500" />
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">
                      No AI Analysis Yet
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Extract structured personal info, skills, experience,
                      education, and projects from your resume.
                    </p>
                    <button
                      type="button"
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Analyzing Resume...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Analyze Resume with AI
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-indigo-100 p-2.5">
                    <Sparkles className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      AI Extracted Resume Information
                    </h2>
                    <p className="text-sm text-slate-500">
                      Structured information extracted from your resume
                    </p>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <UserRound className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">
                      Personal Information
                    </h3>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(analysis.personal_information ?? {}).map(
                      ([key, value]) =>
                        value ? (
                          <div key={key}>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                              {key.replace(/_/g, " ")}
                            </p>
                            <p className="mt-1 wrap-break-word text-sm font-medium text-slate-800">
                              {value}
                            </p>
                          </div>
                        ) : null,
                    )}
                  </div>
                </div>

                {/* Professional Summary */}
                {analysis.professional_summary && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="mb-3 font-semibold text-slate-900">
                      Professional Summary
                    </h3>
                    <p className="text-sm leading-7 text-slate-600">
                      {analysis.professional_summary}
                    </p>
                  </div>
                )}

                {/* Skills */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Code2 className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">
                      Skills
                      <span className="ml-2 rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-600">
                        {analysis.skills?.length ?? 0}
                      </span>
                    </h3>
                  </div>
                  {analysis.skills?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {analysis.skills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">No skills found.</p>
                  )}
                </div>

                {/* Work Experience */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-5 flex items-center gap-2">
                    <BriefcaseBusiness className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">
                      Work Experience
                    </h3>
                  </div>
                  {analysis.experience?.length ? (
                    <div className="space-y-6">
                      {analysis.experience.map((item, index) => (
                        <div
                          key={index}
                          className="border-l-2 border-indigo-200 pl-4"
                        >
                          <h4 className="font-semibold text-slate-900">
                            {item.role || "Role not specified"}
                          </h4>
                          <p className="mt-1 text-sm font-medium text-indigo-600">
                            {item.company || "Company not specified"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {[item.start_date, item.end_date]
                              .filter(Boolean)
                              .join(" - ") || "Duration not specified"}
                          </p>
                          {item.description?.length > 0 && (
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                              {item.description.map((description, i) => (
                                <li key={i}>{description}</li>
                              ))}
                            </ul>
                          )}
                          {item.technologies?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {item.technologies.map((technology, i) => (
                                <span
                                  key={i}
                                  className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"
                                >
                                  {technology}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No work experience found.
                    </p>
                  )}
                </div>

                {/* Education */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">Education</h3>
                  </div>
                  {analysis.education?.length ? (
                    <div className="space-y-4">
                      {analysis.education.map((item, index) => (
                        <div key={index} className="rounded-lg bg-slate-50 p-4">
                          <h4 className="font-semibold text-slate-800">
                            {item.degree || "Degree not specified"}
                          </h4>
                          <p className="mt-1 text-sm text-indigo-600">
                            {item.institution || "Institution not specified"}
                          </p>
                          {item.specialization && (
                            <p className="mt-1 text-sm text-slate-600">
                              {item.specialization}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-slate-400">
                            {[item.start_year, item.end_year]
                              .filter(Boolean)
                              .join(" - ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No education details found.
                    </p>
                  )}
                </div>

                {/* Projects */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Code2 className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">Projects</h3>
                  </div>
                  {analysis.projects?.length ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      {analysis.projects.map((project, index) => (
                        <div
                          key={index}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-4"
                        >
                          <h4 className="font-semibold text-slate-800">
                            {project.name || "Project"}
                          </h4>
                          {project.description && (
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              {project.description}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {project.technologies?.map((technology, i) => (
                              <span
                                key={i}
                                className="rounded-md bg-white px-2 py-1 text-xs text-slate-600"
                              >
                                {technology}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">No projects found.</p>
                  )}
                </div>

                {/* Certifications */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Award className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">
                      Certifications
                    </h3>
                  </div>
                  {analysis.certifications?.length ? (
                    <div className="space-y-3">
                      {analysis.certifications.map((certification, index) => (
                        <div key={index}>
                          <p className="font-medium text-slate-800">
                            {certification.name || "Certification"}
                          </p>
                          <p className="text-sm text-slate-500">
                            {[certification.issuer, certification.year]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No certifications found.
                    </p>
                  )}
                </div>

                {/* Languages */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Languages className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-semibold text-slate-900">Languages</h3>
                  </div>
                  {analysis.languages?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {analysis.languages.map((language, index) => (
                        <span
                          key={index}
                          className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700"
                        >
                          {language}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No languages found.
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    AI-extracted information may contain errors. Review these
                    details against the original resume before using them.
                  </p>
                </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Quality Report */}
            {activeTab === "quality" && (
              <div>
                {qualityError && (
                  <div className="mb-4 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                    {qualityError}
                  </div>
                )}

                {qualityLoading ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600" />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      Groq AI is reviewing your resume quality...
                    </p>
                  </div>
                ) : qualityReport ? (
                  <QualityReport report={qualityReport} />
                ) : (
                  <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center">
                    <Award className="mx-auto h-10 w-10 text-emerald-500" />
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">
                      No Quality Report Yet
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Evaluate resume completeness and get personalized
                      improvement recommendations.
                    </p>
                    <button
                      type="button"
                      onClick={handleQualityAnalysis}
                      disabled={qualityLoading}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Award className="h-4 w-4" />
                      Analyze Resume Quality
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: AI Resume Improvement */}
            {activeTab === "improvement" && (
              <div>
                {!analysis ? (
                  <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-8 text-center">
                    <Wand2 className="mx-auto h-10 w-10 text-violet-500" />
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">
                      Analyze Resume First
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Run AI analysis to unlock section-by-section resume
                      improvements.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenImprovement}
                      disabled={preparingImprovement || analyzing}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                    >
                      {preparingImprovement ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Preparing...
                        </>
                      ) : (
                        <>
                          <Wand2 className="h-4 w-4" />
                          Prepare &amp; Open Improvement
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <ResumeImprovement resumeId={result.resume_id} />
                )}
              </div>
            )}

            {/* Tab 5: Generate Resume PDF */}
            {activeTab === "pdf" && (
              <div>
                {!analysis ? (
                  <div className="rounded-xl border border-dashed border-rose-200 bg-rose-50/40 p-8 text-center">
                    <FileDown className="mx-auto h-10 w-10 text-rose-500" />
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">
                      Analyze Resume First
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Extract your structured resume profile before generating a
                      formatted PDF.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenPdf}
                      disabled={preparingPdf || analyzing}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      {preparingPdf ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Preparing...
                        </>
                      ) : (
                        <>
                          <FileDown className="h-4 w-4" />
                          Prepare &amp; Open PDF Generator
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <ResumePDFGenerator resumeId={result.resume_id} />
                )}
              </div>
            )}

            <button
              type="button"
              onClick={resetUpload}
              className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Upload className="h-4 w-4" />
              Upload Another Resume
            </button>
          </section>
        )}
      </div>
    </div>
    </>
  );
}
