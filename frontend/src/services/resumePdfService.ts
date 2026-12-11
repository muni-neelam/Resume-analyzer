
import api from "./api";

export type ResumeTemplate =
  | "modern"
  | "classic"
  | "executive"
  | "minimalist"
  | "creative";

export const generateResumePDF = async (
  resumeId: string,
  template: ResumeTemplate
): Promise<Blob> => {
  const response = await api.post(
    `/api/resume-pdf/${resumeId}`,
    { template },
    { responseType: "blob" }
  );

  return response.data;
};
