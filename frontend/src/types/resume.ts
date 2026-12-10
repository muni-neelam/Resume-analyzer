export interface ResumeUploadData {
  resume_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  page_count: number | null;
  character_count: number;
  extracted_text: string;
}

export interface ResumeUploadResponse {
  success: boolean;
  message: string;
  data: ResumeUploadData;
}

export interface PersonalInformation {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedin: string | null;
  github: string | null;
  portfolio: string | null;
}

export interface WorkExperience {
  company: string | null;
  role: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string[];
  technologies: string[];
}

export interface Education {
  institution: string | null;
  degree: string | null;
  specialization: string | null;
  start_year: string | null;
  end_year: string | null;
}

export interface Project {
  name: string | null;
  description: string | null;
  technologies: string[];
}

export interface Certification {
  name: string | null;
  issuer: string | null;
  year: string | null;
}

export interface ResumeInformation {
  personal_information: PersonalInformation;
  professional_summary: string | null;
  skills: string[];
  experience: WorkExperience[];
  education: Education[];
  projects: Project[];
  certifications: Certification[];
  languages: string[];
}

export interface ResumeAnalysisResponse {
  success: boolean;
  message: string;
  data: {
    resume_id: string;
    ai_provider: string;
    ai_model: string;
    analysis_truncated: boolean;
    resume_information: ResumeInformation;
  };
}

export interface QualitySectionScore {
  section: string;
  score: number;
  max_score: number;
  feedback: string;
}

export interface QualityRecommendation {
  priority: "high" | "medium" | "low";
  category: string;
  issue: string;
  recommendation: string;
}

export interface QualityAIInsights {
  technical_skills: string[];
  soft_skills: string[];
  strengths: string[];
  improvement_areas: string[];
  missing_sections: string[];
  recommendations: QualityRecommendation[];
  improved_summary: string | null;
}

export interface QualityReport {
  overall_score: number;
  rating: string;
  score_breakdown: QualitySectionScore[];
  ai_insights: QualityAIInsights;
  analyzed_at: string;
}

export interface QualityAnalysisResponse {
  success: boolean;
  message: string;
  data: {
    resume_id: string;
    quality_report: QualityReport;
  };
}