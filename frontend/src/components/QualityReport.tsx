import {
  Award,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  TrendingUp,
  Code2,
  Users,
  FileWarning,
  Sparkles,
} from "lucide-react";

import type { QualityReport as QualityReportType } from "../types/resume";

interface Props {
  report: QualityReportType;
}

function getScoreColor(score: number) {
  if (score >= 85) return "text-green-600";
  if (score >= 70) return "text-blue-600";
  if (score >= 50) return "text-amber-600";
  return "text-red-600";
}

function getProgressColor(score: number) {
  if (score >= 85) return "bg-green-500";
  if (score >= 70) return "bg-blue-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
}

export default function QualityReport({ report }: Props) {
  const insights = report.ai_insights;

  return (
    <div className="mt-8 space-y-6">

      {/* Overall Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-6 flex items-center gap-2">
          <Award className="h-6 w-6 text-indigo-600" />

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Resume Quality Report
            </h2>

            <p className="text-sm text-slate-500">
              Resume completeness and presentation assessment
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">

          <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full border-[10px] border-indigo-100">
            <span
              className={`text-4xl font-bold ${getScoreColor(
                report.overall_score
              )}`}
            >
              {report.overall_score}
            </span>

            <span className="text-xs text-slate-500">
              Out of 100
            </span>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
              {report.rating}
            </span>

            <h3 className="mt-3 text-lg font-semibold text-slate-900">
              Your resume quality score
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              This score measures the completeness of your resume
              sections and the quality of the information provided.
              It is not a job selection prediction.
            </p>
          </div>
        </div>
      </div>

      {/* Section Scores */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">

        <h3 className="mb-5 font-semibold text-slate-900">
          Section-wise Score
        </h3>

        <div className="space-y-5">
          {report.score_breakdown.map((item) => {
            const percentage =
              item.max_score > 0
                ? (item.score / item.max_score) * 100
                : 0;

            return (
              <div key={item.section}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-700">
                    {item.section}
                  </span>

                  <span className="text-sm font-semibold text-slate-800">
                    {item.score}/{item.max_score}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${getProgressColor(
                      percentage
                    )}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {item.feedback}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skills */}
      <div className="grid gap-5 md:grid-cols-2">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Code2 className="h-5 w-5 text-indigo-600" />

            <h3 className="font-semibold text-slate-900">
              Technical Skills
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {insights.technical_skills.length > 0 ? (
              insights.technical_skills.map((skill, index) => (
                <span
                  key={index}
                  className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700"
                >
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-sm text-slate-400">
                No technical skills identified.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-green-600" />

            <h3 className="font-semibold text-slate-900">
              Soft Skills
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {insights.soft_skills.length > 0 ? (
              insights.soft_skills.map((skill, index) => (
                <span
                  key={index}
                  className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700"
                >
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-sm text-slate-400">
                No soft skills identified.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Strengths */}
      <div className="rounded-xl border border-green-100 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />

          <h3 className="font-semibold text-slate-900">
            Resume Strengths
          </h3>
        </div>

        {insights.strengths.length > 0 ? (
          <ul className="space-y-3">
            {insights.strengths.map((item, index) => (
              <li key={index} className="flex gap-2 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">
            No strengths identified.
          </p>
        )}
      </div>

      {/* Improvement Areas */}
      <div className="rounded-xl border border-amber-100 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-amber-600" />

          <h3 className="font-semibold text-slate-900">
            Areas to Improve
          </h3>
        </div>

        {insights.improvement_areas.length > 0 ? (
          <ul className="space-y-3">
            {insights.improvement_areas.map((item, index) => (
              <li key={index} className="flex gap-2 text-sm text-slate-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">
            No major improvement areas identified.
          </p>
        )}
      </div>

      {/* Missing Sections */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <FileWarning className="h-5 w-5 text-orange-600" />

          <h3 className="font-semibold text-slate-900">
            Missing or Incomplete Sections
          </h3>
        </div>

        {insights.missing_sections.length > 0 ? (
          <ul className="space-y-2">
            {insights.missing_sections.map((item, index) => (
              <li
                key={index}
                className="rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-800"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-green-600">
            No missing sections identified.
          </p>
        )}
      </div>

      {/* Recommendations */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-indigo-600" />

          <h3 className="font-semibold text-slate-900">
            AI Improvement Recommendations
          </h3>
        </div>

        {insights.recommendations.length > 0 ? (
          <div className="space-y-4">
            {insights.recommendations.map((item, index) => (
              <div
                key={index}
                className="rounded-lg border border-slate-100 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {item.category}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.priority === "high"
                        ? "bg-red-50 text-red-700"
                        : item.priority === "medium"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-green-50 text-green-700"
                    }`}
                  >
                    {item.priority.toUpperCase()} PRIORITY
                  </span>
                </div>

                <p className="text-sm text-slate-500">
                  <span className="font-medium text-slate-700">
                    Issue:
                  </span>{" "}
                  {item.issue}
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  <span className="font-medium text-indigo-700">
                    Recommendation:
                  </span>{" "}
                  {item.recommendation}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No recommendations generated.
          </p>
        )}
      </div>

      {/* Improved Summary */}
      {insights.improved_summary && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />

            <h3 className="font-semibold text-slate-900">
              Improved Professional Summary
            </h3>
          </div>

          <p className="text-sm leading-7 text-slate-700">
            {insights.improved_summary}
          </p>

          <button
            type="button"
            onClick={() =>
              navigator.clipboard.writeText(insights.improved_summary!)
            }
            className="mt-4 rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
          >
            Copy Improved Summary
          </button>
        </div>
      )}

      <p className="text-xs leading-5 text-slate-400">
        AI recommendations are suggestions, not verified facts.
        Review them before changing your resume. Never add achievements
        or skills that you cannot substantiate.
      </p>
    </div>
  );
}