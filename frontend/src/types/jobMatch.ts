
export interface SkillAnalysis {
  matching_skills: string[];
  missing_skills: string[];
  additional_skills: string[];
}

export interface RequirementAnalysis {
  requirement: string;
  candidate_evidence: string | null;
  status: "met" | "partially_met" | "not_met";
}

export interface JobMatchInsights {
  overall_assessment: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  experience_match: string;
  education_match: string;
  skill_analysis: SkillAnalysis;
  requirement_analysis: RequirementAnalysis[];
}

export interface JobMatchReport {
  match_score: number;
  rating: string;
  insights: JobMatchInsights;
}

export interface JobMatchResponse {
  success: boolean;
  message: string;
  data: {
    resume_id: string;
    job_match: JobMatchReport;
  };
}
