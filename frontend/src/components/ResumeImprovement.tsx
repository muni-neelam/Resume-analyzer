
import { useState } from "react";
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

      <div>
        <h2 className="text-xl font-bold text-slate-900">
          AI Resume Improvement
        </h2>
        <p className="text-sm text-slate-500">
          Improve your resume content with AI.
        </p>
      </div>

      <div>
        <label className="mb-2 block font-medium">
          Select Section
        </label>

        <select
          value={section}
          onChange={(e) => {
            setSection(e.target.value as ImprovementSection);
            setResult(null);
          }}
          className="w-full rounded-lg border p-3"
        >
          <option value="professional_summary">
            Professional Summary
          </option>
          <option value="experience">
            Work Experience
          </option>
          <option value="projects">
            Projects
          </option>
        </select>
      </div>

      <div>
        <label className="mb-2 block font-medium">
          Original Content
        </label>

        <textarea
          value={originalContent}
          onChange={(e) => {
            setOriginalContent(e.target.value);
            setResult(null);
          }}
          rows={6}
          maxLength={10000}
          placeholder="Paste your resume content..."
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label className="mb-2 block font-medium">
          Target Job Role
        </label>

        <input
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="Example: Python Backend Developer"
          maxLength={150}
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label className="mb-2 block font-medium">
          Writing Tone
        </label>

        <select
          value={tone}
          onChange={(e) =>
            setTone(e.target.value as ImprovementTone)
          }
          className="w-full rounded-lg border p-3"
        >
          <option value="professional">Professional</option>
          <option value="concise">Concise</option>
          <option value="achievement_oriented">
            Achievement Oriented
          </option>
        </select>
      </div>

      <button
        onClick={handleImprove}
        disabled={loading || originalContent.trim().length < 10}
        className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Improving..." : "Improve Resume"}
      </button>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {result && (
        <div className="space-y-5">

          <div>
            <h3 className="mb-2 font-semibold">
              Original Content
            </h3>
            <div className="rounded-lg bg-gray-50 p-4">
              {result.original_content}
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-semibold text-slate-900">
              Improved Content
            </h3>
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
                {toBulletPoints(result.improved_content).map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? "Copied!" : "Copy Improved Content"}
            </button>
          </div>

          <div>
            <h3 className="font-semibold">Changes Made</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.changes_made.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">
              Missing Information
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.missing_information.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Suggestions</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.suggestions.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

        </div>
      )}
    </div>
  );
}
