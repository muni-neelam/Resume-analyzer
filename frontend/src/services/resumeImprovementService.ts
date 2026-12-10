
import api from "./api";
import type {
  ImprovementRequest,
  ImprovementResponse
} from "../types/resumeImprovement";

export const improveResumeContent = async (
  resumeId: string,
  payload: ImprovementRequest
): Promise<ImprovementResponse> => {
  const response = await api.post<ImprovementResponse>(
    `/api/resume-improvement/${resumeId}`,
    payload
  );

  return response.data;
};
