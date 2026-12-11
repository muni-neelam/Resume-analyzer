import { useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { analyzeJobMatch } from "../services/jobMatchService";
import type { JobMatchReport } from "../types/jobMatch";

interface Props {
  resumeId: string;
}

export default function JobMatcher({ resumeId }: Props) {
  const [jobDescription, setJobDescription] = useState("");
  const [report, setReport] = useState<JobMatchReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAnalyze = async () => {
    if (jobDescription.trim().length < 50) {
      setError("Please enter a job description with at least 50 characters.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setReport(null);

      const response = await analyzeJobMatch(resumeId, jobDescription.trim());

      setReport(response.data.job_match);
    } catch {
      setError("Unable to analyze job match. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-2.5">
          <BriefcaseBusiness className="h-6 w-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Job Description Matching
          </h2>
          <p className="text-sm text-slate-500">
            Compare your resume against a specific job.
          </p>
        </div>
      </div>

      <textarea
        value={jobDescription}
        onChange={(e) => setJobDescription(e.target.value)}
        placeholder="Paste the complete job description here..."
        rows={8}
        maxLength={15000}
        className="w-full rounded-xl border border-slate-300 p-4 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />

      <div className="flex justify-between text-sm text-slate-500">
        <span>Minimum 50 characters</span>
        <span>{jobDescription.length}/15000</span>
      </div>

      <button
        type="button"
        onClick={handleAnalyze}
        disabled={loading || jobDescription.trim().length < 50}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing Match...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Analyze Job Match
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

      {report && (
        <div className="space-y-6 border-t border-slate-200 pt-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-linear-to-r from-blue-50 to-indigo-50 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Job Match Score
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <h3 className="text-4xl font-bold text-slate-900">
                  {report.match_score}%
                </h3>
                <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                  {report.rating}
                </span>
              </div>
            </div>
            <div className="w-full sm:max-w-xs">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, report.match_score))}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">Overall Assessment</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {report.insights.overall_assessment}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <h3>Matching Skills</h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {report.insights.skill_analysis.matching_skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/70"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <XCircle className="h-4 w-4 text-rose-500" />
                <h3>Missing Skills</h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {report.insights.skill_analysis.missing_skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200/70"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <h3>Strengths</h3>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                {report.insights.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <h3>Recommendations</h3>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                {report.insights.recommendations.map((item, index) => (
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
