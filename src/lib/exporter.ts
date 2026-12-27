import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle,
} from 'docx';
import { saveAs } from 'file-saver';
import { Project } from '../types';

function safeFileName(title: string, ext: string): string {
  const base = (title || 'Project_Brief')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 50);
  return `${base || 'Project_Brief'}.${ext}`;
}

export function formatRequirementsText(project: Project): string {
  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  const missing = project.missingChecks.filter((m) => m.isMissing);

  const lines: string[] = [
    `REQUIREMENTS SUMMARY — ${project.brief.title}`,
    `Project Type: ${project.brief.projectType}`,
    '',
    'CONFIRMED REQUIREMENTS:',
    ...(confirmed.length
      ? confirmed.map((r, i) => `${i + 1}. [${r.priority}] ${r.title} — Evidence: "${r.evidenceQuote}"${r.humanVerified ? ' (Verified)' : ''}`)
      : ['None yet.']),
    '',
    'UNCLEAR REQUIREMENTS (NEEDS CLARIFICATION):',
    ...(unclear.length
      ? unclear.map((r, i) => `${i + 1}. [${r.priority}] ${r.title} — Evidence: "${r.evidenceQuote}" | Suggestion: ${r.clarificationSuggestion || 'Clarify scope'}`)
      : ['None detected.']),
    '',
    'MISSING INFORMATION:',
    ...(missing.length
      ? missing.map((m) => `- ${m.label}: ${m.value}`)
      : ['All key project fields provided.']),
  ];
  return lines.join('\n');
}

export function formatQuestionsText(project: Project): string {
  const lines: string[] = [
    `CLARIFICATION QUESTIONS — ${project.brief.title}`,
    'Please share answers to the questions below so we can finalize the project brief:',
    '',
  ];
  if (project.questions.length === 0) {
    lines.push('No pending clarification questions.');
  } else {
    project.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.priority}] ${q.question}`);
      if (q.status === 'answered' && q.answer.trim()) {
        lines.push(`   Client Answer: ${q.answer.trim()}`);
      } else {
        lines.push(`   Status: ${q.status.toUpperCase()}`);
      }
    });
  }
  return lines.join('\n');
}

export function formatChecklistText(project: Project): string {
  const done = project.checklist.filter((c) => c.completed).length;
  const lines: string[] = [
    `DELIVERABLES CHECKLIST — ${project.brief.title}`,
    `Progress: ${done} / ${project.checklist.length} completed`,
    '',
  ];
  if (project.checklist.length === 0) {
    lines.push('No confirmed deliverables yet.');
  } else {
    project.checklist.forEach((item) => {
      lines.push(`${item.completed ? '[x]' : '[ ]'} [${item.priority}] ${item.label}`);
    });
  }
  return lines.join('\n');
}

export function formatShareReadyBrief(project: Project): string {
  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  const missing = project.missingChecks.filter((m) => m.isMissing);

  const lines: string[] = [
    `========================================`,
    `PROJECT BRIEF: ${project.brief.title}`,
    `========================================`,
    `Project Type : ${project.brief.projectType}`,
    `Client       : ${project.clientName || 'Not specified'}`,
    `Status       : ${project.brief.status}`,
    `Last Updated : ${new Date(project.updatedAt).toLocaleDateString()}`,
    '',
    `OVERVIEW`,
    `--------`,
    project.brief.overview || 'Project overview not added yet.',
    '',
    `KEY DETAILS`,
    `-----------`,
    `Budget              : ${project.brief.budget}`,
    `Deadline            : ${project.brief.deadline}`,
    `Scope               : ${project.brief.scope}`,
    `Content Ownership   : ${project.brief.contentOwner}`,
    `Acceptance Criteria : ${project.brief.acceptanceCriteria}`,
    '',
    `CONFIRMED REQUIREMENTS (${confirmed.length})`,
    `----------------------`,
    ...(confirmed.length
      ? confirmed.map((r) => `- [${r.priority}] ${r.title} (Evidence: "${r.evidenceQuote}")`)
      : ['- None yet']),
    '',
    `UNCLEAR REQUIREMENTS (${unclear.length})`,
    `--------------------`,
    ...(unclear.length
      ? unclear.map((r) => `- [${r.priority}] ${r.title} (${r.reviewStatus || 'open'}) — "${r.evidenceQuote}"`)
      : ['- None']),
    '',
    `MISSING INFORMATION (${missing.length})`,
    `-------------------`,
    ...(missing.length
      ? missing.map((m) => `- ${m.label}: ${m.value}`)
      : ['- All key fields confirmed']),
    '',
    `DELIVERABLES CHECKLIST (${project.checklist.length})`,
    `----------------------`,
    ...(project.checklist.length
      ? project.checklist.map((c) => `${c.completed ? '[x]' : '[ ]'} ${c.label}`)
      : ['- No deliverables added']),
    '',
    `CLARIFICATION QUESTIONS (${project.questions.length})`,
    `-----------------------`,
    ...(project.questions.length
      ? project.questions.map((q, i) => `${i + 1}. [${q.priority}] ${q.question}${q.answer ? `\n   Answer: ${q.answer}` : ''}`)
      : ['- No questions']),
    '',
    `Generated with BriefReady AI`,
  ];

  return lines.join('\n');
}

export function downloadTextFile(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, fileName);
}

export function downloadBriefTxt(project: Project): void {
  downloadTextFile(formatShareReadyBrief(project), safeFileName(`${project.brief.title}_Brief`, 'txt'));
}

export function downloadChecklistTxt(project: Project): void {
  downloadTextFile(formatChecklistText(project), safeFileName(`${project.brief.title}_Checklist`, 'txt'));
}

/**
 * Feature 16: Client-ready PDF export via jsPDF + autoTable.
 */
export function exportProjectPdf(project: Project): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(project.brief.title || 'Project Brief', 40, 42);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${project.brief.projectType}  |  Status: ${project.brief.status}  |  Generated: ${new Date().toLocaleDateString()}`,
    40,
    64
  );
  y = 116;

  // Overview
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Project Overview', 40, y);
  y += 16;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const overviewLines = doc.splitTextToSize(
    project.brief.overview || 'Structured project brief generated from client requirements.',
    pageWidth - 80
  );
  doc.text(overviewLines, 40, y);
  y += overviewLines.length * 14 + 16;

  // Key Details Table
  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Key Field', 'Value']],
    body: [
      ['Client Name', project.clientName || 'To Be Confirmed'],
      ['Budget', project.brief.budget],
      ['Deadline', project.brief.deadline],
      ['Scope', project.brief.scope],
      ['Content Ownership', project.brief.contentOwner],
      ['Acceptance Criteria', project.brief.acceptanceCriteria],
    ],
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], fontSize: 10 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;

  // Confirmed Requirements
  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Confirmed Requirement', 'Priority', 'Evidence Quote', 'Verified']],
    body: confirmed.length
      ? confirmed.map((r) => [
          r.title,
          r.priority,
          `"${r.evidenceQuote}"`,
          r.humanVerified ? 'Yes' : 'Pending',
        ])
      : [['No confirmed requirements yet.', '-', '-', '-']],
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], fontSize: 9.5 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;

  // Unclear Requirements
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  if (unclear.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Unclear Requirement', 'Priority', 'Vague Quote', 'Suggested Clarification']],
      body: unclear.map((r) => [
        r.title,
        r.priority,
        `"${r.evidenceQuote}"`,
        r.clarificationSuggestion || 'Clarify with client',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [217, 119, 6], fontSize: 9.5 },
      bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  }

  // Clarification Questions
  if (project.questions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['#', 'Priority', 'Clarification Question', 'Status / Answer']],
      body: project.questions.map((q, i) => [
        String(i + 1),
        q.priority,
        q.question,
        q.answer ? `Answered: ${q.answer}` : q.status.toUpperCase(),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [71, 85, 105], fontSize: 9.5 },
      bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  }

  // Deliverables Checklist
  if (project.checklist.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Status', 'Priority', 'Approved Deliverable']],
      body: project.checklist.map((c) => [
        c.completed ? 'Done' : 'Pending',
        c.priority,
        c.label,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], fontSize: 9.5 },
      bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    });
  }

  doc.save(safeFileName(`${project.brief.title}_Project_Brief`, 'pdf'));
}

/**
 * Feature 16: Client-ready DOCX export via docx + file-saver.
 */
export async function exportProjectDocx(project: Project): Promise<void> {
  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  const missing = project.missingChecks.filter((m) => m.isMissing);

  const sectionHeading = (text: string) =>
    new Paragraph({
      text,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 100 },
      border: {
        bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 6 },
      },
    });

  const bullet = (lead: string, rest: string) =>
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({ text: `• ${lead}: `, bold: true }),
        new TextRun({ text: rest }),
      ],
    });

  const children: Paragraph[] = [
    new Paragraph({
      text: project.brief.title || 'Project Brief',
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `${project.brief.projectType}  |  Status: ${project.brief.status}  |  Client: ${project.clientName || 'Not specified'}  |  ${new Date().toLocaleDateString()}`,
          italics: true,
          color: '64748B',
        }),
      ],
    }),
    sectionHeading('Project Overview'),
    new Paragraph({
      text: project.brief.overview || 'Structured project brief generated by BriefReady AI.',
      spacing: { after: 120 },
    }),
    sectionHeading('Key Project Details'),
    bullet('Budget', project.brief.budget),
    bullet('Deadline', project.brief.deadline),
    bullet('Scope', project.brief.scope),
    bullet('Content Ownership', project.brief.contentOwner),
    bullet('Acceptance Criteria', project.brief.acceptanceCriteria),
    sectionHeading(`Confirmed Requirements (${confirmed.length})`),
    ...(confirmed.length
      ? confirmed.map((r) =>
          bullet(`[${r.priority}] ${r.title}`, `${r.description} (Evidence: "${r.evidenceQuote}")`)
        )
      : [new Paragraph({ text: 'No confirmed requirements yet.' })]),
    sectionHeading(`Unclear Requirements (${unclear.length})`),
    ...(unclear.length
      ? unclear.map((r) =>
          bullet(
            `[${r.priority}] ${r.title}`,
            `Evidence: "${r.evidenceQuote}" — ${r.clarificationSuggestion || 'Clarify with client'}`
          )
        )
      : [new Paragraph({ text: 'No unclear requirements flagged.' })]),
    sectionHeading(`Missing Information (${missing.length})`),
    ...(missing.length
      ? missing.map((m) => bullet(m.label, m.value))
      : [new Paragraph({ text: 'All key details provided.' })]),
    sectionHeading(`Clarification Questions (${project.questions.length})`),
    ...(project.questions.length
      ? project.questions.map(
          (q, i) =>
            new Paragraph({
              spacing: { after: 80 },
              children: [
                new TextRun({ text: `${i + 1}. [${q.priority}] `, bold: true }),
                new TextRun({ text: q.question }),
                ...(q.answer
                  ? [new TextRun({ text: `  — Answer: ${q.answer}`, italics: true, color: '047857' })]
                  : []),
              ],
            })
        )
      : [new Paragraph({ text: 'No clarification questions.' })]),
    sectionHeading(`Deliverables Checklist (${project.checklist.length})`),
    ...(project.checklist.length
      ? project.checklist.map(
          (c) =>
            new Paragraph({
              text: `${c.completed ? '☑' : '☐'} [${c.priority}] ${c.label}`,
              spacing: { after: 60 },
            })
        )
      : [new Paragraph({ text: 'No deliverables added yet.' })]),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 400 },
      children: [
        new TextRun({
          text: 'Prepared with BriefReady AI',
          size: 18,
          italics: true,
          color: '94A3B8',
        }),
      ],
    }),
  ];

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, safeFileName(`${project.brief.title}_Project_Brief`, 'docx'));
}
