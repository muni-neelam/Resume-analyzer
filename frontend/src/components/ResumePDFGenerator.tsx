
import { useEffect, useState } from "react";
import {
  generateResumePDF,
  type ResumeTemplate
} from "../services/resumePdfService";

interface Props {
  resumeId: string;
}

interface TemplateOption {
  id: ResumeTemplate;
  name: string;
  description: string;
  premium?: boolean;
}

const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: "modern",
    name: "Modern",
    description: "Blue accents and centered header.",
  },
  {
    id: "classic",
    name: "Classic",
    description: "Traditional black and white layout.",
  },
  {
    id: "executive",
    name: "Executive",
    description: "Dark navy banner with gold accents.",
    premium: true,
  },
  {
    id: "minimalist",
    name: "Minimalist",
    description: "Editorial serif typography & teal rule.",
    premium: true,
  },
  {
    id: "creative",
    name: "Creative",
    description: "Indigo tinted header with left accent.",
    premium: true,
  },
];

function TemplatePreview({ id }: { id: ResumeTemplate }) {
  if (id === "executive") {
    return (
      <div className="mb-3 overflow-hidden rounded border border-slate-200 bg-white">
        <div className="border-b-2 border-amber-600 bg-slate-900 p-2.5">
          <div className="h-2 w-20 rounded bg-white" />
          <div className="mt-1.5 h-1 w-24 rounded bg-slate-400" />
        </div>
        <div className="p-3">
          <div className="h-1.5 w-1/3 rounded bg-amber-600" />
          <div className="mt-2 h-1.5 w-full rounded bg-slate-200" />
          <div className="mt-1.5 h-1.5 w-4/5 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (id === "minimalist") {
    return (
      <div className="mb-3 rounded border border-slate-200 bg-white p-3">
        <div className="h-2 w-20 rounded bg-slate-900" />
        <div className="mt-2 h-0.5 w-full bg-teal-700" />
        <div className="mt-3 h-1.5 w-1/3 rounded bg-teal-700" />
        <div className="mt-2 h-1.5 w-full rounded bg-slate-200" />
        <div className="mt-1.5 h-1.5 w-4/5 rounded bg-slate-200" />
      </div>
    );
  }

  if (id === "creative") {
    return (
      <div className="mb-3 rounded border border-slate-200 bg-white p-3">
        <div className="border-l-4 border-indigo-600 bg-indigo-50 p-2">
          <div className="h-2 w-20 rounded bg-indigo-900" />
          <div className="mt-1.5 h-1 w-24 rounded bg-indigo-400" />
        </div>
        <div className="mt-3 h-1.5 w-1/3 rounded bg-indigo-600" />
        <div className="mt-2 h-1.5 w-full rounded bg-slate-200" />
      </div>
    );
  }

  if (id === "classic") {
    return (
      <div className="mb-3 rounded border border-slate-200 bg-white p-3">
        <div className="h-2 w-20 rounded bg-gray-800" />
        <div className="mt-3 h-1.5 w-full rounded bg-gray-200" />
        <div className="mt-2 h-1.5 w-4/5 rounded bg-gray-200" />
        <div className="mt-4 h-1.5 w-1/3 rounded bg-gray-500" />
        <div className="mt-2 h-1.5 w-full rounded bg-gray-200" />
      </div>
    );
  }

  return (
    <div className="mb-3 rounded border border-slate-200 bg-white p-3">
      <div className="mx-auto h-2 w-20 rounded bg-blue-600" />
      <div className="mt-3 h-1.5 w-full rounded bg-gray-200" />
      <div className="mt-2 h-1.5 w-4/5 rounded bg-gray-200" />
      <div className="mt-4 h-1.5 w-1/3 rounded bg-blue-300" />
      <div className="mt-2 h-1.5 w-full rounded bg-gray-200" />
    </div>
  );
}

export default function ResumePDFGenerator({ resumeId }: Props) {
  const [template, setTemplate] =
    useState<ResumeTemplate>("modern");

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError("");

      const pdfBlob = await generateResumePDF(
        resumeId,
        template
      );

      if (pdfBlob.type !== "application/pdf") {
        throw new Error("The server did not return a PDF file.");
      }

      const newUrl = URL.createObjectURL(pdfBlob);

      setPdfUrl((oldUrl) => {
        if (oldUrl) {
          URL.revokeObjectURL(oldUrl);
        }

        return newUrl;
      });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate resume PDF."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!pdfUrl) return;

    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = `professional_resume_${template}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-6">

      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Generate Your Resume
        </h2>

        <p className="text-sm text-slate-500">
          Choose a template and generate your professional resume.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATE_OPTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTemplate(item.id);
              setPdfUrl((old) => {
                if (old) URL.revokeObjectURL(old);
                return null;
              });
            }}
            className={`rounded-xl border p-4 text-left transition ${
              template === item.id
                ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-100"
                : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60"
            }`}
          >
            <TemplatePreview id={item.id} />

            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">{item.name}</h3>
              {item.premium && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  Premium
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">{item.description}</p>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Generating PDF..." : "Generate Resume PDF"}
      </button>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {pdfUrl && (
        <div className="space-y-4">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Resume Preview</h3>

            <button
              type="button"
              onClick={handleDownload}
              className="rounded-lg bg-green-600 px-5 py-2 text-white"
            >
              Download PDF
            </button>
          </div>

          <iframe
            src={pdfUrl}
            title="Generated Resume Preview"
            className="h-[750px] w-full rounded-lg border"
          />

        </div>
      )}

    </div>
  );
}
