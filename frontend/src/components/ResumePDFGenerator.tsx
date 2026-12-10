
import { useEffect, useState } from "react";
import {
  generateResumePDF,
  type ResumeTemplate
} from "../services/resumePdfService";

interface Props {
  resumeId: string;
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
    link.download = "professional_resume.pdf";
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

      <div className="grid gap-4 sm:grid-cols-2">

        <button
          type="button"
          onClick={() => {
            setTemplate("modern");
            setPdfUrl((old) => {
              if (old) URL.revokeObjectURL(old);
              return null;
            });
          }}
          className={`rounded-xl border p-5 text-left ${
            template === "modern"
              ? "border-blue-600 bg-blue-50"
              : "border-gray-200"
          }`}
        >
          <div className="mb-3 rounded border bg-white p-3">
            <div className="mx-auto h-2 w-20 rounded bg-blue-600" />
            <div className="mt-3 h-1.5 w-full rounded bg-gray-200" />
            <div className="mt-2 h-1.5 w-4/5 rounded bg-gray-200" />
            <div className="mt-4 h-1.5 w-1/3 rounded bg-blue-300" />
            <div className="mt-2 h-1.5 w-full rounded bg-gray-200" />
          </div>

          <h3 className="font-semibold">Modern</h3>
          <p className="text-sm text-gray-500">
            Blue accents and clean sections.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTemplate("classic");
            setPdfUrl((old) => {
              if (old) URL.revokeObjectURL(old);
              return null;
            });
          }}
          className={`rounded-xl border p-5 text-left ${
            template === "classic"
              ? "border-blue-600 bg-blue-50"
              : "border-gray-200"
          }`}
        >
          <div className="mb-3 rounded border bg-white p-3">
            <div className="h-2 w-20 rounded bg-gray-800" />
            <div className="mt-3 h-1.5 w-full rounded bg-gray-200" />
            <div className="mt-2 h-1.5 w-4/5 rounded bg-gray-200" />
            <div className="mt-4 h-1.5 w-1/3 rounded bg-gray-500" />
            <div className="mt-2 h-1.5 w-full rounded bg-gray-200" />
          </div>

          <h3 className="font-semibold">Classic</h3>
          <p className="text-sm text-gray-500">
            Traditional black and white layout.
          </p>
        </button>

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
