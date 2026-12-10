import api from "./api";
import type { JobMatchResponse } from "../types/jobMatch";

export const analyzeJobMatch = async (
  resumeId: string,
  jobDescription: string
): Promise<JobMatchResponse> => {
  const response = await api.post<JobMatchResponse>(
    `/api/job-match/${resumeId}`,
    {
      job_description: jobDescription,
    }
  );

  return response.data;
};
