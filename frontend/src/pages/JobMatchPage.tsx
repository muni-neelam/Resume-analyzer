import { ArrowLeft, BriefcaseBusiness, FileText } from "lucide-react";
import JobMatcher from "../components/JobMatcher";

interface JobMatchPageProps {
  resumeId: string;
  fileName?: string;
  onBack: () => void;
}

export default function JobMatchPage({
  resumeId,
  fileName,
  onBack,
}: JobMatchPageProps) {
  return (
    <div className="min-h-screen bg-linear-to-b from-slate-50 to-slate-100 p-4 sm:p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 p-3 shadow-lg shadow-blue-600/20">
              <BriefcaseBusiness className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Job Matching Analysis
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Compare your resume against any job description.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </header>

        {fileName && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-xs">
            <FileText className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              Matching resume:{" "}
              <strong className="font-semibold text-slate-900">
                {fileName}
              </strong>
            </span>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <JobMatcher resumeId={resumeId} />
        </section>
      </div>
    </div>
  );
}
