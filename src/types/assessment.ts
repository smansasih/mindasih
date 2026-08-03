export type AssessmentStatus = "draft" | "submitted";

export type AssessmentResponseSummary = {
  id: string;
  status: AssessmentStatus;
  submitted_at: string | null;
  updated_at: string | null;
};

export type AssessmentInstrumentSummary = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  estimated_minutes: number | null;
  target_roles: string[];
  response: AssessmentResponseSummary | null;
  question_count: number;
};

export type AssessmentDimension = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
};

export type AssessmentQuestion = {
  id: string;
  code: string;
  dimension_id: string;
  prompt: string;
  sort_order: number;
  is_reverse: boolean;
};

export type AssessmentAnswer = {
  question_id: string;
  score: number;
};

export type AssessmentScaleOption = {
  value: number;
  label: string;
};

export type AssessmentDimensionScore = {
  dimension_id: string;
  dimension_code: string;
  dimension_name: string;
  score: number | null;
  answered: number;
  total: number;
};

export type MindsetCategoryCode = "G" | "GF" | "FG" | "F" | "INCOMPLETE";

export type MindsetCategory = {
  code: MindsetCategoryCode;
  label: string;
  name: string;
  description: string;
  intervention_required: boolean;
  recommendation: string;
};

export type AssessmentScore = {
  overall_score: number | null;
  total_score: number | null;
  max_score: number;
  percentage: number | null;
  level: string;
  category: MindsetCategory;
  answered: number;
  total: number;
  dimension_scores: AssessmentDimensionScore[];
};

export type AssessmentInstrumentDetail = AssessmentInstrumentSummary & {
  instructions: string | null;
  scale_min: number;
  scale_max: number;
  scale_min_label: string | null;
  scale_max_label: string | null;
  scale_options: AssessmentScaleOption[];
  dimensions: AssessmentDimension[];
  questions: AssessmentQuestion[];
  answers: AssessmentAnswer[];
  score: AssessmentScore;
  can_submit: boolean;
};

export type SaveAssessmentRequest = {
  answers: AssessmentAnswer[];
  submit?: boolean;
};

export type SaveAssessmentResult = {
  response: AssessmentResponseSummary;
  answers: AssessmentAnswer[];
  score: AssessmentScore;
};

export type AssessmentInterventionCandidate = {
  response_id: string;
  instrument_id: string;
  instrument_title: string;
  profile_id: string;
  full_name: string;
  username: string | null;
  employee_number: string | null;
  position_name: string | null;
  submitted_at: string | null;
  score: AssessmentScore;
  recommended_stage: "supervision" | "coaching" | "follow_up";
};
