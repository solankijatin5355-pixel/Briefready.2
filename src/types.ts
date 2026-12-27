export type Priority = 'High' | 'Medium' | 'Low';

export type RequirementCategory = 'confirmed' | 'unclear' | 'missing';

export type EvidenceStatus = 'verified' | 'unverified' | 'flagged' | 'corrected';

export type UnclearReviewStatus = 'open' | 'clarified' | 'resolved';

export type QuestionStatus = 'pending' | 'asked' | 'answered';

export type BriefStatus = 'Draft' | 'In Review' | 'Approved' | 'Final';

export type ProjectType =
  | 'E-commerce Website'
  | 'Website'
  | 'Web Application'
  | 'Mobile App'
  | 'Portfolio Website'
  | 'Restaurant Website'
  | 'Booking Application'
  | 'Dashboard / Admin Panel'
  | 'SaaS Platform'
  | 'Custom Software Project';

export interface RequirementItem {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  priority: Priority;
  priorityReason?: string;
  isSecurityRelated?: boolean;
  isDeadlineRelated?: boolean;
  evidenceQuote: string;
  evidenceSentence?: string;
  evidenceStatus: EvidenceStatus;
  humanVerified: boolean;
  source: 'rules' | 'ai' | 'manual';
  /** For unclear items */
  vagueTerms?: string[];
  clarificationSuggestion?: string;
  reviewStatus?: UnclearReviewStatus;
  /** For confirmed items integrated with checklist */
  includeInChecklist?: boolean;
}

export interface MissingFieldCheck {
  id: string;
  field: 'Budget' | 'Deadline' | 'Scope' | 'Content Ownership' | 'Acceptance Criteria' | 'Target Audience' | 'Design Preferences' | 'Hosting & Domain' | 'Other';
  label: string;
  value: string; // "To Be Confirmed" or actual value
  isMissing: boolean;
  priority: Priority;
  reason: string;
  evidenceQuote?: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  category: 'missing' | 'unclear' | 'scope' | 'technical' | 'general';
  priority: Priority;
  relatedItemId?: string;
  status: QuestionStatus;
  answer: string;
  source: 'rules' | 'ai' | 'manual';
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  priority: Priority;
  requirementId?: string;
  approved: boolean;
}

export interface ProjectBrief {
  title: string;
  overview: string;
  projectType: ProjectType;
  budget: string;
  deadline: string;
  scope: string;
  contentOwner: string;
  acceptanceCriteria: string;
  status: BriefStatus;
  reviewedBeforeApproval: boolean;
  lastEditedAt: string;
}

export interface UploadedDocMeta {
  fileName: string;
  fileType: 'pdf' | 'docx';
  fileSize: number;
  extractedAt: string;
  extractedCharCount: number;
  pageCount?: number;
  warnings?: string[];
}

export interface AnalysisMeta {
  engine: 'rules' | 'ai' | 'hybrid';
  provider?: 'openai' | 'gemini' | 'custom';
  model?: string;
  analyzedAt: string;
  runCount: number;
  confidenceNote: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  clientName: string;
  originalRequest: string;
  uploadedDoc?: UploadedDocMeta;
  projectType: ProjectType;
  requirements: RequirementItem[];
  missingChecks: MissingFieldCheck[];
  questions: ClarificationQuestion[];
  checklist: ChecklistItem[];
  brief: ProjectBrief;
  analysisMeta?: AnalysisMeta;
  createdAt: string;
  updatedAt: string;
}

export interface AIProviderSettings {
  enabled: boolean;
  provider: 'openai' | 'gemini';
  apiKey: string;
  model: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  updatedAt: string;
  aiSettings: AIProviderSettings;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
  createdAt: string;
  updatedAt: string;
  aiSettings: AIProviderSettings;
}

export interface PasswordResetToken {
  email: string;
  code: string;
  expiresAt: number;
}
