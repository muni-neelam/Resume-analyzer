
import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { improveResumeContent } from "../services/resumeImprovementService";
import type {
  ImprovementResult,
  ImprovementSection,
  ImprovementTone
} from "../types/resumeImprovement";

interface Props {
  resumeId: string;
}

const toBulletPoints = (text: string): string[] => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[•\-*]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);

  if (lines.length > 1) return lines;

  // If the AI returned a single paragraph with multiple sentences, split by sentence boundaries.
  const sentences = text
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.replace(/^\s*(?:[•\-*]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);

  return sentences.length > 0 ? sentences : [text.trim()].filter(Boolean);
};

export default function ResumeImprovement({ resumeId }: Props) {
  const [section, setSection] =
    useState<ImprovementSection>("professional_summary");

  const [originalContent, setOriginalContent] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [tone, setTone] =
    useState<ImprovementTone>("professional");

  const [result, setResult] =
    useState<ImprovementResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleImprove = async () => {
    if (originalContent.trim().length < 10) {
      setError("Please enter at least 10 characters.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await improveResumeContent(resumeId, {
        section,
        original_content: originalContent.trim(),
        target_role: targetRole.trim() || undefined,
        tone
      });

      setResult(response.data.improvement);
    } catch {
      setError("Unable to improve resume content.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(
        result.improved_content
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy content. Check clipboard permissions.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-violet-50 p-2.5">
          <Wand2 className="h-6 w-6 text-violet-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            AI Resume Improvement
          </h2>
          <p className="text-sm text-slate-500">
            Polish any section with stronger action verbs and role-aligned phrasing.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Select Section
          </label>
          <select
            value={section}
            onChange={(e) => {
              setSection(e.target.value as ImprovementSection);
              setResult(null);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          >
            <option value="professional_summary">Professional Summary</option>
            <option value="experience">Work Experience</option>
            <option value="projects">Projects</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Writing Tone
          </label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as ImprovementTone)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          >
            <option value="professional">Professional</option>
            <option value="concise">Concise</option>
            <option value="achievement_oriented">Achievement Oriented</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Target Job Role <span className="text-slate-400">(optional)</span>
        </label>
        <input
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="Example: Python Backend Developer"
          maxLength={150}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="block text-sm font-medium text-slate-700">
            Original Content
          </label>
          <span className="text-xs text-slate-400">
            {originalContent.length}/10000
          </span>
        </div>
        <textarea
          value={originalContent}
          onChange={(e) => {
            setOriginalContent(e.target.value);
            setResult(null);
          }}
          rows={6}
          maxLength={10000}
          placeholder="Paste the resume section text you want to improve..."
          className="w-full rounded-xl border border-slate-300 p-4 text-sm leading-relaxed text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
      </div>

      <button
        type="button"
        onClick={handleImprove}
        disabled={loading || originalContent.trim().length < 10}
        className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Improving Content...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Improve Resume
          </>
        )}
      </button>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-6 border-t border-slate-200 pt-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Original Content
              </h3>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {result.original_content}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
                  Improved Content
                </h3>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
                {toBulletPoints(result.improved_content).map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Changes Made
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-600">
                {result.changes_made.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                Missing Information
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-600">
                {result.missing_information.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Lightbulb className="h-4 w-4 text-indigo-600" />
                Suggestions
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-600">
                {result.suggestions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
