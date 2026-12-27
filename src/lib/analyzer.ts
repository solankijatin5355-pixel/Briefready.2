import {
  AnalysisMeta,
  ChecklistItem,
  ClarificationQuestion,
  EvidenceStatus,
  MissingFieldCheck,
  Priority,
  ProjectBrief,
  ProjectType,
  RequirementItem,
} from '../types';
import { generateId } from './crypto';

export interface AnalysisResult {
  projectType: ProjectType;
  suggestedTitle: string;
  requirements: RequirementItem[];
  missingChecks: MissingFieldCheck[];
  questions: ClarificationQuestion[];
  checklist: ChecklistItem[];
  brief: ProjectBrief;
  analysisMeta: AnalysisMeta;
}

const PRIORITY_ORDER: Record<Priority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

export function sortByPriority<T extends { priority: Priority }>(items: T[]): T[] {
  return [...items].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function findSentenceForQuote(text: string, quote: string): string {
  const sentences = splitSentences(text);
  const qLower = quote.toLowerCase().trim();
  if (!qLower) return sentences[0] || text.slice(0, 200);
  const found = sentences.find((s) => s.toLowerCase().includes(qLower));
  return found || text.slice(0, 220);
}

/**
 * Feature 5: Verify a requirement's quote against the original client request.
 * Also checks sentence-level negation/context so keyword-only false positives are flagged.
 */
export function verifyEvidenceAgainstText(
  originalText: string,
  quote: string,
  requirementTitle: string
): { status: EvidenceStatus; sentence: string; note: string } {
  const normText = originalText.toLowerCase();
  const normQuote = quote.trim().toLowerCase();

  if (!normQuote) {
    return {
      status: 'flagged',
      sentence: '',
      note: 'No source quote provided. Please attach evidence from the original request.',
    };
  }

  const idx = normText.indexOf(normQuote);
  if (idx === -1) {
    // Check fuzzy word overlap
    const quoteWords = normQuote.split(/\s+/).filter((w) => w.length > 2);
    const matched = quoteWords.filter((w) => normText.includes(w));
    if (quoteWords.length > 0 && matched.length / quoteWords.length >= 0.7) {
      return {
        status: 'unverified',
        sentence: findSentenceForQuote(originalText, matched[0]),
        note: 'Partial phrase match only — please verify wording carefully.',
      };
    }
    return {
      status: 'flagged',
      sentence: '',
      note: 'Unsupported claim: quote not found in original client request.',
    };
  }

  const sentence = findSentenceForQuote(originalText, quote);
  const sentLower = sentence.toLowerCase();
  const negations = [
    "don't need",
    'do not need',
    "don't want",
    'do not want',
    'no need for',
    'without ',
    'exclude ',
    'not required',
    'nahi chahiye',
    'nhi chahiye',
    'maybe later',
    'future phase',
    'not now',
    'optional',
  ];
  const hasNegation = negations.some((neg) => sentLower.includes(neg));
  const titleMentionsOptional = requirementTitle.toLowerCase().includes('optional');
  if (hasNegation && !titleMentionsOptional) {
    return {
      status: 'flagged',
      sentence,
      note: 'Context warning: sentence contains negation or exclusion language (e.g., "don\'t need", "without", "later"). Human review required.',
    };
  }

  return {
    status: 'verified',
    sentence,
    note: 'Exact quote matched in original request with consistent context.',
  };
}

interface PatternRule {
  title: string;
  description: string;
  patterns: RegExp[];
  priority: Priority;
  priorityReason: string;
  isSecurityRelated?: boolean;
  isDeadlineRelated?: boolean;
  deliverable?: string;
}

const FEATURE_RULES: PatternRule[] = [
  {
    title: 'E-commerce Storefront',
    description: 'Online store with product catalog and shopping experience.',
    patterns: [/\be-?commerce\b/i, /\bonline\s+(store|shop)\b/i, /\bshopping\s+cart\b/i, /\badd\s+to\s+cart\b/i, /\bproduct\s+catalog\b/i, /\bsell\s+products?\b/i],
    priority: 'High',
    priorityReason: 'Core business requirement defining the platform.',
    deliverable: 'Build E-commerce Website',
  },
  {
    title: 'Login & Authentication System',
    description: 'Secure user sign-in, signup, and session access control.',
    patterns: [/\blogin\b/i, /\bsign\s?-?in\b/i, /\bsign\s?-?up\b/i, /\bregister\b/i, /\buser\s+accounts?\b/i, /\bauthentication\b/i, /\bauth\b/i, /\bforgot\s+password\b/i, /\botp\b/i],
    priority: 'High',
    priorityReason: 'Security-critical requirement for protected access.',
    isSecurityRelated: true,
    deliverable: 'Implement Login & Authentication System',
  },
  {
    title: 'Payment Gateway Integration',
    description: 'Online payment processing (UPI, cards, wallets, or checkout).',
    patterns: [/\bpayment\s*gateway\b/i, /\bpay\s+online\b/i, /\bonline\s+payment\b/i, /\bcheckout\b/i, /\bstripe\b/i, /\brazorpay\b/i, /\bpaypal\b/i, /\bupi\b/i, /\bcredit\s+card\b/i, /\bbilling\b/i],
    priority: 'High',
    priorityReason: 'Revenue & security-critical integration.',
    isSecurityRelated: true,
    deliverable: 'Integrate Payment Gateway',
  },
  {
    title: 'Admin Dashboard / Panel',
    description: 'Back-office management dashboard for monitoring data and users.',
    patterns: [/\badmin\s*(dashboard|panel|portal)?\b/i, /\bback[- ]?office\b/i, /\bmanage\s+orders\b/i, /\bmanage\s+users\b/i, /\bdashboard\b/i],
    priority: 'High',
    priorityReason: 'Essential for operational management.',
    isSecurityRelated: true,
    deliverable: 'Create Admin Dashboard',
  },
  {
    title: 'Contact Form',
    description: 'Interactive contact or inquiry form for visitors.',
    patterns: [/\bcontact\s*form\b/i, /\binquiry\s*form\b/i, /\benquiry\s*form\b/i, /\bget\s+in\s+touch\s+form\b/i, /\bcontact\s+us\b/i],
    priority: 'Medium',
    priorityReason: 'Key lead generation capability.',
    deliverable: 'Build Contact Form',
  },
  {
    title: 'Booking & Scheduling System',
    description: 'Appointment, table, or slot reservation workflow.',
    patterns: [/\bbooking\b/i, /\bappointment\b/i, /\breservation\b/i, /\bschedule\b/i, /\btime\s+slot\b/i],
    priority: 'High',
    priorityReason: 'Core transactional workflow.',
    deliverable: 'Implement Booking & Scheduling System',
  },
  {
    title: 'Search & Filtering',
    description: 'Search bar with category, price, or attribute filters.',
    patterns: [/\bsearch\b/i, /\bfilter(s|ing)?\b/i, /\bsort(ing)?\b/i],
    priority: 'Medium',
    priorityReason: 'Improves usability and product discovery.',
    deliverable: 'Add Search & Filtering Functionality',
  },
  {
    title: 'Responsive Mobile-Friendly Layout',
    description: 'UI adapts cleanly across desktop, tablet, and mobile screens.',
    patterns: [/\bresponsive\b/i, /\bmobile[- ]friendly\b/i, /\ball\s+devices\b/i, /\btablet\b/i],
    priority: 'Medium',
    priorityReason: 'Ensures usability across screen sizes.',
    deliverable: 'Implement Responsive Layout',
  },
  {
    title: 'User Profile Management',
    description: 'Users can view and update their account profile information.',
    patterns: [/\bprofile\b/i, /\baccount\s+settings\b/i, /\bmy\s+account\b/i],
    priority: 'Medium',
    priorityReason: 'Supports personalized user experience.',
    deliverable: 'Build User Profile Management',
  },
  {
    title: 'Notifications (Email / SMS / Push)',
    description: 'Automated alerts and confirmations sent to users.',
    patterns: [/\bnotification(s)?\b/i, /\bemail\s+alert\b/i, /\bsms\b/i, /\bpush\s+notification\b/i, /\bwhatsapp\b/i],
    priority: 'Medium',
    priorityReason: 'Improves engagement and order/booking updates.',
    deliverable: 'Configure Notification System',
  },
  {
    title: 'Analytics & Reporting',
    description: 'Reports, charts, and KPI tracking for performance insights.',
    patterns: [/\banalytics\b/i, /\breport(s|ing)?\b/i, /\bcharts?\b/i, /\binsights\b/i, /\bmetrics\b/i],
    priority: 'Medium',
    priorityReason: 'Helps track business performance.',
    deliverable: 'Build Analytics & Reporting Module',
  },
  {
    title: 'Blog / Content Section',
    description: 'Articles, news, or CMS-managed content section.',
    patterns: [/\bblog\b/i, /\barticles?\b/i, /\bnews\b/i, /\bcms\b/i],
    priority: 'Low',
    priorityReason: 'Enhances SEO and content marketing.',
    deliverable: 'Add Blog / CMS Section',
  },
  {
    title: 'Menu / Service Showcase',
    description: 'Structured showcase of menu items, dishes, or services.',
    patterns: [/\bmenu\b/i, /\bservices?\s+page\b/i, /\bportfolio\b/i, /\bgallery\b/i, /\bshowcase\b/i],
    priority: 'Medium',
    priorityReason: 'Core informational content for visitors.',
    deliverable: 'Design Menu / Services Showcase',
  },
  {
    title: 'SEO Optimization',
    description: 'Search engine optimization setup (meta tags, sitemap, structure).',
    patterns: [/\bseo\b/i, /\bgoogle\s+ranking\b/i, /\bsearch\s+engine\b/i],
    priority: 'Medium',
    priorityReason: 'Supports organic traffic growth.',
    deliverable: 'Apply On-Page SEO Setup',
  },
  {
    title: 'Dark Mode / Theme Support',
    description: 'Optional light and dark theme switching.',
    patterns: [/\bdark\s+mode\b/i, /\blight\s+mode\b/i, /\btheme\b/i],
    priority: 'Low',
    priorityReason: 'Nice-to-have visual customization.',
    deliverable: 'Add Theme / Dark Mode Support',
  },
  {
    title: 'Animations & Micro-Interactions',
    description: 'Visual transitions and UI animations.',
    patterns: [/\banimation(s)?\b/i, /\binteractive\b/i, /\btransitions?\b/i],
    priority: 'Low',
    priorityReason: 'Optional visual polish.',
    deliverable: 'Add UI Animations',
  },
  {
    title: 'Role-Based Access Control (Security)',
    description: 'Permissions restricting features by user role.',
    patterns: [/\brole[- ]based\b/i, /\bpermissions?\b/i, /\baccess\s+control\b/i, /\bsecurity\b/i, /\bssl\b/i, /\bencrypt(ion|ed)?\b/i],
    priority: 'High',
    priorityReason: 'Security-critical access protection.',
    isSecurityRelated: true,
    deliverable: 'Implement Role-Based Access Control',
  },
  {
    title: 'File Upload & Export',
    description: 'Upload documents/images and export reports or files.',
    patterns: [/\bupload\b/i, /\bexport\b/i, /\bdownload\b/i, /\bpdf\b/i, /\bdocx\b/i, /\bcsv\b/i],
    priority: 'Medium',
    priorityReason: 'Enables document workflows.',
    deliverable: 'Build File Upload & Export Feature',
  },
  {
    title: 'Multi-language Support',
    description: 'Localization across multiple languages.',
    patterns: [/\bmulti[- ]?language\b/i, /\bhindi\b/i, /\btranslation\b/i, /\blocalization\b/i],
    priority: 'Medium',
    priorityReason: 'Important if targeting diverse regions.',
    deliverable: 'Add Multi-Language Support',
  },
  {
    title: 'API / Third-Party Integration',
    description: 'External REST API, CRM, or third-party service integration.',
    patterns: [/\bapi\b/i, /\bintegration\b/i, /\bwebhook\b/i, /\bcrm\b/i, /\bgoogle\s+maps?\b/i],
    priority: 'High',
    priorityReason: 'External dependency requiring clear specs.',
    deliverable: 'Complete Third-Party API Integration',
  },
  {
    title: 'Inventory Management',
    description: 'Stock tracking and low-stock alerts for products.',
    patterns: [/\binventory\b/i, /\bstock\b/i, /\bsku\b/i],
    priority: 'Medium',
    priorityReason: 'Important for ongoing store operations.',
    deliverable: 'Build Inventory Management',
  },
  {
    title: 'Order Tracking & History',
    description: 'Customers can view past orders and current delivery status.',
    patterns: [/\border\s+tracking\b/i, /\border\s+history\b/i, /\bdelivery\s+status\b/i, /\btrack\s+order\b/i],
    priority: 'Medium',
    priorityReason: 'Improves customer transparency.',
    deliverable: 'Implement Order Tracking & History',
  },
  {
    title: 'Reviews & Ratings',
    description: 'Customers can submit ratings and written feedback.',
    patterns: [/\breviews?\b/i, /\bratings?\b/i, /\btestimonials?\b/i, /\bfeedback\b/i],
    priority: 'Low',
    priorityReason: 'Helpful social proof enhancement.',
    deliverable: 'Add Reviews & Ratings Module',
  },
  {
    title: 'Mobile App Platform (iOS / Android)',
    description: 'Native or cross-platform mobile application.',
    patterns: [/\bmobile\s+app\b/i, /\bandroid\b/i, /\bios\b/i, /\bflutter\b/i, /\breact\s+native\b/i],
    priority: 'High',
    priorityReason: 'Defines core platform and engineering stack.',
    deliverable: 'Develop Mobile Application',
  },
  {
    title: 'Website Build',
    description: 'Custom website designed and developed for the client.',
    patterns: [/\bwebsite\b/i, /\bweb\s+site\b/i, /\blanding\s+page\b/i, /\bweb\s+page\b/i],
    priority: 'High',
    priorityReason: 'Core deliverable explicitly requested.',
    deliverable: 'Build Website',
  },
];

interface VagueRule {
  word: string;
  regex: RegExp;
  title: string;
  description: string;
  suggestion: string;
  priority: Priority;
  isDeadlineRelated?: boolean;
}

const VAGUE_RULES: VagueRule[] = [
  {
    word: 'modern',
    regex: /\bmodern\b/i,
    title: 'Modern Design Style',
    description: '"modern" is subjective and can mean different layouts, colors, and typography.',
    suggestion: 'Share 2–3 reference websites, preferred color palette, and brand style guidelines.',
    priority: 'Medium',
  },
  {
    word: 'ASAP',
    regex: /\basap\b|\bas\s+soon\s+as\s+possible\b|\burgent(ly)?\b|\bjaldi\b/i,
    title: 'ASAP / Urgent Deadline',
    description: 'No exact launch date or milestone schedule is specified.',
    suggestion: 'Confirm a specific target launch date and any interim review milestones.',
    priority: 'High',
    isDeadlineRelated: true,
  },
  {
    word: 'simple',
    regex: /\bsimple\b|\beasy\b|\bminimal(ist)?\b/i,
    title: 'Simple / Minimal Scope',
    description: '"simple" does not define exact page count, flows, or features.',
    suggestion: 'List the exact pages, forms, and user actions expected in version 1.',
    priority: 'Medium',
  },
  {
    word: 'nice / good / attractive',
    regex: /\b(nice|good|attractive|cool|awesome|professional|premium|beautiful|clean|sleek|stunning|accha|badhiya)\b/i,
    title: 'Subjective Visual Quality',
    description: 'Subjective aesthetic descriptor needs concrete design references.',
    suggestion: 'Provide brand assets, typography preferences, or visual mockups to align expectations.',
    priority: 'Medium',
  },
  {
    word: 'fast / quick',
    regex: /\b(fast|quick|speedy|smooth)\b/i,
    title: 'Performance / Speed Expectation',
    description: 'Unclear whether this refers to page load performance or delivery timeline.',
    suggestion: 'Specify target load speed (e.g., < 2s) or delivery timeline expectations.',
    priority: 'Medium',
  },
  {
    word: 'scalable / flexible',
    regex: /\b(scalable|flexible|robust|enterprise|future[- ]proof)\b/i,
    title: 'Scalability & Technical Scale',
    description: 'Expected traffic volume, concurrent users, and growth horizon are not defined.',
    suggestion: 'Estimate expected monthly visitors/users and required future integrations.',
    priority: 'High',
  },
  {
    word: 'user-friendly',
    regex: /\buser[- ]friendly\b|\bintuitive\b/i,
    title: 'User-Friendly UX Requirement',
    description: 'Needs concrete UX expectations and target audience definition.',
    suggestion: 'Describe the target audience, key user journeys, and accessibility requirements.',
    priority: 'Low',
  },
  {
    word: 'cheap / affordable / reasonable',
    regex: /\b(cheap|affordable|reasonable|low\s+budget|budget[- ]friendly)\b/i,
    title: 'Budget Expectation',
    description: 'Relative pricing term without a numeric range or currency.',
    suggestion: 'Confirm a clear numeric budget range and payment milestones.',
    priority: 'High',
  },
  {
    word: 'etc. / and more',
    regex: /\betc\.?\b|\band\s+more\b|\bsimilar\s+features\b|\ball\s+standard\s+features\b/i,
    title: 'Open-Ended Feature Scope',
    description: 'Open-ended phrasing can lead to scope creep during delivery.',
    suggestion: 'Replace open-ended terms with an explicit list of included features.',
    priority: 'High',
  },
  {
    word: 'soon / few days / next week',
    regex: /\b(soon|in\s+a\s+few\s+days|next\s+week|this\s+month|shortly)\b/i,
    title: 'Relative Delivery Timeline',
    description: 'Timeline is expressed relatively rather than as a firm calendar date.',
    suggestion: 'Confirm the exact start date, feedback windows, and launch date.',
    priority: 'High',
    isDeadlineRelated: true,
  },
];

export function detectProjectType(text: string): ProjectType {
  if (/\be-?commerce\b|\bonline\s+(store|shop)\b|\bshopping\s+cart\b|\bcheckout\b/i.test(text)) {
    return 'E-commerce Website';
  }
  if (/\brestaurant\b|\bcafe\b|\bfood\s+delivery\b|\btable\s+booking\b/i.test(text)) {
    return 'Restaurant Website';
  }
  if (/\bportfolio\b|\bpersonal\s+website\b|\bresume\s+site\b/i.test(text)) {
    return 'Portfolio Website';
  }
  if (/\bbooking\s+(app|application|system|platform)\b|\bappointment\b/i.test(text)) {
    return 'Booking Application';
  }
  if (/\bmobile\s+app\b|\bandroid\b|\bios\b|\bflutter\b|\breact\s+native\b/i.test(text)) {
    return 'Mobile App';
  }
  if (/\bsaas\b|\bsubscription\s+platform\b/i.test(text)) {
    return 'SaaS Platform';
  }
  if (/\badmin\s+panel\b|\bdashboard\b/i.test(text)) {
    return 'Dashboard / Admin Panel';
  }
  if (/\bweb\s+app(lication)?\b|\bportal\b/i.test(text)) {
    return 'Web Application';
  }
  if (/\bwebsite\b|\bweb\s+site\b|\blanding\s+page\b/i.test(text)) {
    return 'Website';
  }
  return 'Custom Software Project';
}

function extractBudgetValue(text: string): string | null {
  const patterns = [
    /(?:budget(?:\s+is|\s*:|\s+of|\s+around)?\s*)([₹$€£]\s?[\d,]+(?:\s?(?:k|K|lakh|lakhs|cr|million|M))?)/i,
    /([₹$€£]\s?[\d,]+(?:\s?(?:k|K|lakh|lakhs|cr|million|M))?)(?:\s*(?:budget|total|max))?/i,
    /(?:rs\.?|inr|usd)\s*([\d,]+(?:\s?(?:k|K|lakh|lakhs))?)/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return m[0].replace(/^budget\s*(?:is|:|of|around)?\s*/i, '').trim();
  }
  return null;
}

function extractDeadlineValue(text: string): string | null {
  const patterns = [
    /(?:deadline(?:\s+is|\s*:)?\s*|by\s+|before\s+|launch\s+on\s+)(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d+\s+(?:days?|weeks?|months?))/i,
    /\bwithin\s+(\d+\s+(?:days?|weeks?|months?))\b/i,
    /\bin\s+(\d+\s+(?:weeks?|months?))\b/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return m[1] ? m[1].trim() : m[0].trim();
  }
  return null;
}

function extractContentOwner(text: string): string | null {
  if (/client\s+(will\s+)?provid(e|es)\s+(the\s+)?content|i\s+will\s+provide\s+(the\s+)?content|we\s+will\s+provide\s+(the\s+)?(content|text|images|copy)/i.test(text)) {
    return 'Client will provide content';
  }
  if (/developer\s+(will\s+)?(write|create|provide)\s+(the\s+)?content|you\s+(will\s+)?write\s+(the\s+)?content/i.test(text)) {
    return 'Developer / Agency will create content';
  }
  return null;
}

function extractAcceptanceCriteria(text: string): string | null {
  const m = text.match(/(?:acceptance\s+criteria|considered\s+complete\s+when|project\s+is\s+done\s+when|success\s+criteria)[:\s-]+([^.!?।\n]+)/i);
  return m ? m[1].trim() : null;
}

function extractScopeEstimate(text: string): string | null {
  const m = text.match(/(\d+\s+(?:pages?|screens?|modules?))/i);
  if (m) return `${m[1]} explicitly mentioned`;
  const sentences = splitSentences(text);
  if (sentences.length >= 4 && text.length > 260) {
    return 'Moderately detailed request (confirm full page/screen list)';
  }
  return null;
}

export function generateBriefFromState(params: {
  title: string;
  projectType: ProjectType;
  originalRequest: string;
  requirements: RequirementItem[];
  missingChecks: MissingFieldCheck[];
  existingBrief?: ProjectBrief;
}): ProjectBrief {
  const findMissing = (field: MissingFieldCheck['field']) =>
    params.missingChecks.find((m) => m.field === field);

  const budget = params.existingBrief?.budget && params.existingBrief.budget !== 'To Be Confirmed'
    ? params.existingBrief.budget
    : findMissing('Budget')?.value || 'To Be Confirmed';

  const deadline = params.existingBrief?.deadline && params.existingBrief.deadline !== 'To Be Confirmed'
    ? params.existingBrief.deadline
    : findMissing('Deadline')?.value || 'To Be Confirmed';

  const scope = params.existingBrief?.scope && params.existingBrief.scope !== 'To Be Confirmed'
    ? params.existingBrief.scope
    : findMissing('Scope')?.value || 'To Be Confirmed';

  const contentOwner = params.existingBrief?.contentOwner && params.existingBrief.contentOwner !== 'To Be Confirmed'
    ? params.existingBrief.contentOwner
    : findMissing('Content Ownership')?.value || 'To Be Confirmed';

  const acceptanceCriteria =
    params.existingBrief?.acceptanceCriteria && params.existingBrief.acceptanceCriteria !== 'To Be Confirmed'
      ? params.existingBrief.acceptanceCriteria
      : findMissing('Acceptance Criteria')?.value || 'To Be Confirmed';

  const confirmedCount = params.requirements.filter((r) => r.category === 'confirmed').length;
  const unclearCount = params.requirements.filter((r) => r.category === 'unclear').length;

  const autoOverview = `Structured project brief for ${params.title}. Based on the client's original request, ${confirmedCount} confirmed requirement${confirmedCount === 1 ? '' : 's'} and ${unclearCount} unclear item${unclearCount === 1 ? '' : 's'} requiring clarification were identified.`;

  return {
    title: params.title,
    overview: params.existingBrief?.overview?.trim() || autoOverview,
    projectType: params.projectType,
    budget,
    deadline,
    scope,
    contentOwner,
    acceptanceCriteria,
    status: params.existingBrief?.status || 'Draft',
    reviewedBeforeApproval: params.existingBrief?.reviewedBeforeApproval || false,
    lastEditedAt: new Date().toISOString(),
  };
}

export function buildChecklistFromConfirmed(requirements: RequirementItem[]): ChecklistItem[] {
  const confirmed = requirements.filter(
    (r) => r.category === 'confirmed' && r.includeInChecklist !== false
  );
  return sortByPriority(confirmed).map((r) => ({
    id: generateId('chk'),
    label: r.title,
    completed: false,
    priority: r.priority,
    requirementId: r.id,
    approved: true,
  }));
}

export function generateQuestionsFromFindings(
  requirements: RequirementItem[],
  missingChecks: MissingFieldCheck[]
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];
  const seen = new Set<string>();

  const pushQ = (q: Omit<ClarificationQuestion, 'id'>) => {
    const key = q.question.toLowerCase().trim();
    if (seen.has(key)) return;
    seen.add(key);
    questions.push({ ...q, id: generateId('q') });
  };

  // Missing requirement questions
  for (const m of missingChecks) {
    if (!m.isMissing) continue;
    let questionText = `Could you clarify your ${m.label.toLowerCase()}?`;
    if (m.field === 'Budget') questionText = 'What is your target budget range for this project?';
    if (m.field === 'Deadline') questionText = 'What is your exact deadline or target launch date?';
    if (m.field === 'Scope') questionText = 'How many pages, screens, or core modules do you need in the first version?';
    if (m.field === 'Content Ownership') questionText = 'Who will provide the content (text, images, logo, product data)?';
    if (m.field === 'Acceptance Criteria') questionText = 'What acceptance criteria will define when this project is complete and ready for sign-off?';
    if (m.field === 'Hosting & Domain') questionText = 'Do you already have a domain name and hosting provider, or should we set them up?';
    if (m.field === 'Target Audience') questionText = 'Who is the primary target audience for this product?';

    pushQ({
      question: questionText,
      category: 'missing',
      priority: m.priority,
      relatedItemId: m.id,
      status: 'pending',
      answer: '',
      source: 'rules',
    });
  }

  // Unclear requirement questions
  for (const r of requirements.filter((item) => item.category === 'unclear')) {
    const term = r.vagueTerms?.[0] || r.title;
    pushQ({
      question: `Regarding "${term}": ${r.clarificationSuggestion || `Can you provide specific details for ${r.title}?`}`,
      category: 'unclear',
      priority: r.priority,
      relatedItemId: r.id,
      status: 'pending',
      answer: '',
      source: 'rules',
    });
  }

  return sortByPriority(questions);
}

export function runRulesBasedAnalysis(
  rawText: string,
  previousRunCount = 0
): AnalysisResult {
  const text = rawText.trim();
  const projectType = detectProjectType(text);
  const suggestedTitle = projectType === 'Custom Software Project'
    ? 'New Software Project'
    : projectType;

  const requirements: RequirementItem[] = [];
  const addedTitles = new Set<string>();

  // 1. Confirmed Requirements Detection (Feature 2 & Feature 15)
  for (const rule of FEATURE_RULES) {
    // Avoid duplicating generic "Website Build" when "E-commerce Storefront" already matched
    if (rule.title === 'Website Build' && addedTitles.has('E-commerce Storefront')) {
      continue;
    }
    let matchedQuote = '';
    for (const pat of rule.patterns) {
      const m = text.match(pat);
      if (m) {
        matchedQuote = m[0];
        break;
      }
    }
    if (!matchedQuote) continue;

    const evidence = verifyEvidenceAgainstText(text, matchedQuote, rule.title);
    addedTitles.add(rule.title);

    requirements.push({
      id: generateId('req'),
      title: rule.title,
      description: rule.description,
      category: 'confirmed',
      priority: rule.priority,
      priorityReason: rule.priorityReason,
      isSecurityRelated: rule.isSecurityRelated,
      isDeadlineRelated: rule.isDeadlineRelated,
      evidenceQuote: matchedQuote,
      evidenceSentence: evidence.sentence,
      evidenceStatus: evidence.status,
      humanVerified: false,
      source: 'rules',
      includeInChecklist: true,
    });
  }

  // Ensure at least one confirmed item if text mentions something generic
  if (requirements.length === 0 && text.length > 0) {
    const firstSnippet = splitSentences(text)[0]?.slice(0, 80) || text.slice(0, 80);
    requirements.push({
      id: generateId('req'),
      title: projectType,
      description: 'Detected core project scope from client message.',
      category: 'confirmed',
      priority: 'High',
      priorityReason: 'Primary project deliverable.',
      evidenceQuote: firstSnippet,
      evidenceSentence: splitSentences(text)[0] || firstSnippet,
      evidenceStatus: 'unverified',
      humanVerified: false,
      source: 'rules',
      includeInChecklist: true,
    });
  }

  // 2. Unclear Requirements Detection (Feature 3)
  for (const vague of VAGUE_RULES) {
    const m = text.match(vague.regex);
    if (!m) continue;
    const matchedQuote = m[0];
    const evidence = verifyEvidenceAgainstText(text, matchedQuote, vague.title);
    requirements.push({
      id: generateId('req'),
      title: vague.title,
      description: vague.description,
      category: 'unclear',
      priority: vague.priority,
      priorityReason: vague.isDeadlineRelated
        ? 'Deadline clarity is critical for scheduling and delivery.'
        : 'Ambiguous requirement that should be clarified before build starts.',
      isDeadlineRelated: vague.isDeadlineRelated,
      evidenceQuote: matchedQuote,
      evidenceSentence: evidence.sentence,
      evidenceStatus: evidence.status,
      humanVerified: false,
      source: 'rules',
      vagueTerms: [matchedQuote],
      clarificationSuggestion: vague.suggestion,
      reviewStatus: 'open',
      includeInChecklist: false,
    });
  }

  // 3. Missing Requirements Detection (Feature 4)
  const budgetVal = extractBudgetValue(text);
  const deadlineVal = extractDeadlineValue(text);
  const scopeVal = extractScopeEstimate(text);
  const contentVal = extractContentOwner(text);
  const acceptanceVal = extractAcceptanceCriteria(text);
  const hasHosting = /\b(domain|hosting|vercel|aws|cloud|server|deploy)\b/i.test(text);

  const missingChecks: MissingFieldCheck[] = [
    {
      id: generateId('mis'),
      field: 'Budget',
      label: 'Budget',
      value: budgetVal || 'To Be Confirmed',
      isMissing: !budgetVal,
      priority: 'High',
      reason: budgetVal
        ? 'Budget indicator detected in request.'
        : 'Client did not specify a budget or price range.',
      evidenceQuote: budgetVal || undefined,
    },
    {
      id: generateId('mis'),
      field: 'Deadline',
      label: 'Deadline',
      value: deadlineVal || 'To Be Confirmed',
      isMissing: !deadlineVal,
      priority: 'High',
      reason: deadlineVal
        ? 'Timeline / deadline mention found.'
        : 'Exact launch date or delivery timeline is missing.',
      evidenceQuote: deadlineVal || undefined,
    },
    {
      id: generateId('mis'),
      field: 'Scope',
      label: 'Project Scope',
      value: scopeVal || 'To Be Confirmed',
      isMissing: !scopeVal,
      priority: 'High',
      reason: scopeVal
        ? 'Scope clues detected in the client request.'
        : 'Exact page count, screens, or feature boundaries are not sufficiently defined.',
    },
    {
      id: generateId('mis'),
      field: 'Content Ownership',
      label: 'Content Ownership',
      value: contentVal || 'To Be Confirmed',
      isMissing: !contentVal,
      priority: 'Medium',
      reason: contentVal
        ? 'Content ownership specified.'
        : 'Unclear who will supply text copy, images, branding, or product data.',
    },
    {
      id: generateId('mis'),
      field: 'Acceptance Criteria',
      label: 'Acceptance Criteria',
      value: acceptanceVal || 'To Be Confirmed',
      isMissing: !acceptanceVal,
      priority: 'Medium',
      reason: acceptanceVal
        ? 'Acceptance criteria mentioned.'
        : 'No definition of when the project is considered complete and accepted.',
    },
    {
      id: generateId('mis'),
      field: 'Hosting & Domain',
      label: 'Hosting & Domain',
      value: hasHosting ? 'Mentioned (Confirm Details)' : 'To Be Confirmed',
      isMissing: !hasHosting,
      priority: 'Low',
      reason: hasHosting
        ? 'Hosting/domain mentioned — confirm credentials and ownership.'
        : 'Deployment environment, domain, and hosting ownership not mentioned.',
    },
  ];

  // Add missing items as priority-sorted summary requirements? Keep missingChecks structured & clean!
  const sortedReqs = sortByPriority(requirements);
  const questions = generateQuestionsFromFindings(sortedReqs, missingChecks);
  const checklist = buildChecklistFromConfirmed(sortedReqs);
  const brief = generateBriefFromState({
    title: suggestedTitle,
    projectType,
    originalRequest: text,
    requirements: sortedReqs,
    missingChecks,
  });

  return {
    projectType,
    suggestedTitle,
    requirements: sortedReqs,
    missingChecks,
    questions,
    checklist,
    brief,
    analysisMeta: {
      engine: 'rules',
      analyzedAt: new Date().toISOString(),
      runCount: previousRunCount + 1,
      confidenceNote:
        'Analyzed with built-in Rules-Based Engine. Review highlighted evidence quotes and verify each item before approving.',
    },
  };
}
