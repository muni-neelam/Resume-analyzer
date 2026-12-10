
export type ImprovementSection =
  | "professional_summary"
  | "experience"
  | "projects";

export type ImprovementTone =
  | "professional"
  | "concise"
  | "achievement_oriented";

export interface ImprovementRequest {
  section: ImprovementSection;
  original_content: string;
  target_role?: string;
  tone: ImprovementTone;
}

export interface ImprovementResult {
  section: string;
  original_content: string;
  improved_content: string;
  changes_made: string[];
  missing_information: string[];
  suggestions: string[];
}

export interface ImprovementResponse {
  success: boolean;
  message: string;
  data: {
    improvement: ImprovementResult;
  };
}
