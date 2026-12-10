import { useState } from "react";
import { BriefcaseBusiness } from "lucide-react";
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
        onClick={handleAnalyze}
        disabled={loading || jobDescription.trim().length < 50}
        className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Analyzing..." : "Analyze Job Match"}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {report && (
        <div className="space-y-5">
          <div className="rounded-xl bg-blue-50 p-5">
            <p className="text-sm text-gray-600">Job Match Score</p>
            <h3 className="text-4xl font-bold text-blue-700">
              {report.match_score}%
            </h3>
            <p className="font-medium">{report.rating}</p>
          </div>

          <div>
            <h3 className="font-semibold">Overall Assessment</h3>
            <p className="mt-2 text-gray-600">
              {report.insights.overall_assessment}
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Matching Skills</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {report.insights.skill_analysis.matching_skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold">Missing Skills</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {report.insights.skill_analysis.missing_skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-red-100 px-3 py-1 text-sm text-red-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold">Strengths</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {report.insights.strengths.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Recommendations</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {report.insights.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
