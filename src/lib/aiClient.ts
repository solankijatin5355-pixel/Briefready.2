import { AIProviderSettings, MissingFieldCheck, ProjectType, RequirementItem } from '../types';
import {
  AnalysisResult,
  buildChecklistFromConfirmed,
  generateBriefFromState,
  generateQuestionsFromFindings,
  runRulesBasedAnalysis,
  sortByPriority,
  verifyEvidenceAgainstText,
} from './analyzer';
import { generateId } from './crypto';

const SYSTEM_PROMPT = `You are BriefReady AI, an expert software requirements analyst.
Analyze the client's raw project request and return STRICT JSON ONLY (no markdown fences) matching this exact schema:
{
  "projectType": "E-commerce Website" | "Website" | "Web Application" | "Mobile App" | "Portfolio Website" | "Restaurant Website" | "Booking Application" | "Dashboard / Admin Panel" | "SaaS Platform" | "Custom Software Project",
  "suggestedTitle": "string",
  "overview": "concise 1-2 sentence overview",
  "confirmedRequirements": [
    {
      "title": "string",
      "description": "string",
      "priority": "High" | "Medium" | "Low",
      "priorityReason": "string",
      "isSecurityRelated": boolean,
      "evidenceQuote": "EXACT substring copied from the client request"
    }
  ],
  "unclearRequirements": [
    {
      "title": "string",
      "description": "string",
      "priority": "High" | "Medium" | "Low",
      "vagueTerms": ["string"],
      "evidenceQuote": "EXACT substring copied from the client request",
      "clarificationSuggestion": "string",
      "isDeadlineRelated": boolean
    }
  ],
  "missingFields": [
    {
      "field": "Budget" | "Deadline" | "Scope" | "Content Ownership" | "Acceptance Criteria" | "Hosting & Domain",
      "value": "To Be Confirmed" or extracted exact value,
      "isMissing": boolean,
      "priority": "High" | "Medium" | "Low",
      "reason": "string"
    }
  ],
  "questions": [
    {
      "question": "string",
      "category": "missing" | "unclear" | "scope" | "technical",
      "priority": "High" | "Medium" | "Low"
    }
  ]
}
CRITICAL RULES:
1. Every evidenceQuote MUST be copied verbatim from the client request. Do not invent facts.
2. Check sentence context (negations like "don't need login" should NOT be confirmed requirements).
3. Support English, Hindi, and Hinglish client messages.`;

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('AI response did not contain valid JSON.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callOpenAI(text: string, settings: AIProviderSettings): Promise<Record<string, unknown>> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model || 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Client request:\n"""\n${text}\n"""` },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from OpenAI.');
  return extractJsonObject(content);
}

async function callGemini(text: string, settings: AIProviderSettings): Promise<Record<string, unknown>> {
  const model = settings.model || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: `${SYSTEM_PROMPT}\n\nClient request:\n"""\n${text}\n"""` }],
        },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error('Empty response from Gemini.');
  return extractJsonObject(content);
}

/**
 * Feature 13: Real AI Integration with automatic quote verification and Rules-Based Fallback.
 */
export async function analyzeClientRequest(
  rawText: string,
  aiSettings?: AIProviderSettings,
  previousRunCount = 0
): Promise<AnalysisResult> {
  const text = rawText.trim();
  const shouldUseAI =
    Boolean(aiSettings?.enabled) && Boolean(aiSettings?.apiKey?.trim());

  if (!shouldUseAI || !aiSettings) {
    return runRulesBasedAnalysis(text, previousRunCount);
  }

  try {
    const parsed =
      aiSettings.provider === 'gemini'
        ? await callGemini(text, aiSettings)
        : await callOpenAI(text, aiSettings);

    const projectType = (parsed.projectType as ProjectType) || 'Custom Software Project';
    const suggestedTitle = String(parsed.suggestedTitle || projectType);
    const requirements: RequirementItem[] = [];

    const aiConfirmed = Array.isArray(parsed.confirmedRequirements)
      ? (parsed.confirmedRequirements as Array<Record<string, unknown>>)
      : [];
    for (const item of aiConfirmed) {
      const title = String(item.title || '').trim();
      if (!title) continue;
      const quote = String(item.evidenceQuote || '');
      const check = verifyEvidenceAgainstText(text, quote, title);
      requirements.push({
        id: generateId('req'),
        title,
        description: String(item.description || ''),
        category: 'confirmed',
        priority: (item.priority as 'High' | 'Medium' | 'Low') || 'Medium',
        priorityReason: String(item.priorityReason || 'Assessed by AI'),
        isSecurityRelated: Boolean(item.isSecurityRelated),
        evidenceQuote: quote,
        evidenceSentence: check.sentence,
        evidenceStatus: check.status,
        humanVerified: false,
        source: 'ai',
        includeInChecklist: true,
      });
    }

    const aiUnclear = Array.isArray(parsed.unclearRequirements)
      ? (parsed.unclearRequirements as Array<Record<string, unknown>>)
      : [];
    for (const item of aiUnclear) {
      const title = String(item.title || '').trim();
      if (!title) continue;
      const quote = String(item.evidenceQuote || '');
      const check = verifyEvidenceAgainstText(text, quote, title);
      requirements.push({
        id: generateId('req'),
        title,
        description: String(item.description || ''),
        category: 'unclear',
        priority: (item.priority as 'High' | 'Medium' | 'Low') || 'Medium',
        isDeadlineRelated: Boolean(item.isDeadlineRelated),
        evidenceQuote: quote,
        evidenceSentence: check.sentence,
        evidenceStatus: check.status,
        humanVerified: false,
        source: 'ai',
        vagueTerms: Array.isArray(item.vagueTerms) ? item.vagueTerms.map(String) : [quote].filter(Boolean),
        clarificationSuggestion: String(item.clarificationSuggestion || 'Please provide specific details.'),
        reviewStatus: 'open',
        includeInChecklist: false,
      });
    }

    const aiMissing = Array.isArray(parsed.missingFields)
      ? (parsed.missingFields as Array<Record<string, unknown>>)
      : [];
    const fallbackRules = runRulesBasedAnalysis(text, previousRunCount);
    const missingChecks: MissingFieldCheck[] =
      aiMissing.length > 0
        ? aiMissing.map((m) => ({
            id: generateId('mis'),
            field: (m.field as MissingFieldCheck['field']) || 'Other',
            label: String(m.field || 'Other'),
            value: String(m.value || 'To Be Confirmed'),
            isMissing: Boolean(m.isMissing),
            priority: (m.priority as 'High' | 'Medium' | 'Low') || 'Medium',
            reason: String(m.reason || ''),
          }))
        : fallbackRules.missingChecks;

    const sortedReqs = sortByPriority(requirements);
    const aiQuestions = Array.isArray(parsed.questions)
      ? (parsed.questions as Array<Record<string, unknown>>).map((q) => ({
          id: generateId('q'),
          question: String(q.question || ''),
          category: (q.category as 'missing' | 'unclear' | 'scope' | 'technical' | 'general') || 'general',
          priority: (q.priority as 'High' | 'Medium' | 'Low') || 'Medium',
          status: 'pending' as const,
          answer: '',
          source: 'ai' as const,
        })).filter((q) => q.question.trim().length > 0)
      : generateQuestionsFromFindings(sortedReqs, missingChecks);

    const checklist = buildChecklistFromConfirmed(sortedReqs);
    const brief = generateBriefFromState({
      title: suggestedTitle,
      projectType,
      originalRequest: text,
      requirements: sortedReqs,
      missingChecks,
      existingBrief: parsed.overview
        ? {
            title: suggestedTitle,
            overview: String(parsed.overview),
            projectType,
            budget: 'To Be Confirmed',
            deadline: 'To Be Confirmed',
            scope: 'To Be Confirmed',
            contentOwner: 'To Be Confirmed',
            acceptanceCriteria: 'To Be Confirmed',
            status: 'Draft',
            reviewedBeforeApproval: false,
            lastEditedAt: new Date().toISOString(),
          }
        : undefined,
    });

    return {
      projectType,
      suggestedTitle,
      requirements: sortedReqs,
      missingChecks,
      questions: sortByPriority(aiQuestions),
      checklist,
      brief,
      analysisMeta: {
        engine: 'ai',
        provider: aiSettings.provider,
        model: aiSettings.model,
        analyzedAt: new Date().toISOString(),
        runCount: previousRunCount + 1,
        confidenceNote:
          'Analyzed with Real AI and cross-checked against original client request quotes. Human verification is recommended.',
      },
    };
  } catch (err) {
    const fallback = runRulesBasedAnalysis(text, previousRunCount);
    const reason = err instanceof Error ? err.message : 'AI provider unavailable';
    return {
      ...fallback,
      analysisMeta: {
        ...fallback.analysisMeta,
        engine: 'rules',
        fallbackUsed: true,
        fallbackReason: reason,
        confidenceNote: `AI unavailable (${reason}). Automatically switched to Rules-Based Analysis fallback.`,
      },
    };
  }
}
