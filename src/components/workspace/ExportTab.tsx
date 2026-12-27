import React, { useState } from 'react';
import { Copy, Download, FileDown, FileText, Share2 } from 'lucide-react';
import {
  downloadBriefTxt,
  downloadChecklistTxt,
  exportProjectDocx,
  exportProjectPdf,
  formatChecklistText,
  formatQuestionsText,
  formatRequirementsText,
  formatShareReadyBrief,
} from '../../lib/exporter';
import { Project } from '../../types';

interface ExportTabProps {
  project: Project;
  onNotify: (msg: string) => void;
}

export const ExportTab: React.FC<ExportTabProps> = ({ project, onNotify }) => {
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [previewMode, setPreviewMode] = useState<'brief' | 'questions' | 'requirements' | 'checklist'>('brief');

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    onNotify(`${label} copied to clipboard!`);
  };

  const handleExportPdf = () => {
    setExporting('pdf');
    try {
      exportProjectPdf(project);
      onNotify('PDF exported successfully!');
    } finally {
      setExporting(null);
    }
  };

  const handleExportDocx = async () => {
    setExporting('docx');
    try {
      await exportProjectDocx(project);
      onNotify('DOCX Word document exported successfully!');
    } finally {
      setExporting(null);
    }
  };

  const previewText =
    previewMode === 'brief'
      ? formatShareReadyBrief(project)
      : previewMode === 'questions'
      ? formatQuestionsText(project)
      : previewMode === 'requirements'
      ? formatRequirementsText(project)
      : formatChecklistText(project);

  return (
    <div className="stack">
      {/* Feature 16: Professional PDF / DOCX Export */}
      <div className="card">
        <div className="card-title-row">
          <h3>
            <FileDown size={18} color="#2563eb" />
            Export Client-Ready Documents (Feature 16)
          </h3>
          <span className="muted">Includes title, requirements, questions & your edits</span>
        </div>
        <div className="two-col">
          <div className="req-card" style={{ gap: 12 }}>
            <div>
              <div className="req-title">Export as PDF</div>
              <p className="req-desc">
                Formatted proposal-ready PDF with dark header banner, summary tables, confirmed/unclear
                requirements, questions, and deliverables checklist.
              </p>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleExportPdf}
              disabled={exporting !== null}
            >
              <Download size={16} />
              {exporting === 'pdf' ? 'Generating PDF...' : 'Download PDF Brief'}
            </button>
          </div>

          <div className="req-card" style={{ gap: 12 }}>
            <div>
              <div className="req-title">Export as Word (.docx)</div>
              <p className="req-desc">
                Fully editable Microsoft Word document structured with headings, bullets,
                questions, and deliverables ready for client review.
              </p>
            </div>
            <button
              className="btn btn-success"
              onClick={handleExportDocx}
              disabled={exporting !== null}
            >
              <FileText size={16} />
              {exporting === 'docx' ? 'Generating DOCX...' : 'Download DOCX Brief'}
            </button>
          </div>
        </div>
      </div>

      {/* Feature 10: Copy & Download Actions */}
      <div className="card">
        <div className="card-title-row">
          <h3>
            <Share2 size={18} color="#059669" />
            Copy & Download TXT (Feature 10)
          </h3>
        </div>
        <div className="inline-row" style={{ marginBottom: 14 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => copyText(formatShareReadyBrief(project), 'Project Brief')}
          >
            <Copy size={14} /> Copy Project Brief
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => copyText(formatQuestionsText(project), 'Clarification Questions')}
          >
            <Copy size={14} /> Copy Questions
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => copyText(formatRequirementsText(project), 'Requirements')}
          >
            <Copy size={14} /> Copy Requirements
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              downloadBriefTxt(project);
              onNotify('Edited brief TXT downloaded!');
            }}
          >
            <Download size={14} /> Download Brief (.txt)
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              downloadChecklistTxt(project);
              onNotify('Checklist TXT downloaded!');
            }}
          >
            <Download size={14} /> Download Checklist (.txt)
          </button>
        </div>

        <div className="inline-row" style={{ marginBottom: 10 }}>
          <span className="muted" style={{ fontWeight: 600 }}>Share-Ready Preview:</span>
          {(['brief', 'questions', 'requirements', 'checklist'] as const).map((m) => (
            <button
              key={m}
              className={`btn btn-sm ${previewMode === m ? 'btn-primary' : 'btn-ghost'}`}
              style={{ textTransform: 'capitalize' }}
              onClick={() => setPreviewMode(m)}
            >
              {m}
            </button>
          ))}
        </div>

        <pre
          style={{
            margin: 0,
            padding: 16,
            borderRadius: 10,
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: 12.5,
            lineHeight: 1.6,
            overflowX: 'auto',
            maxHeight: 380,
            whiteSpace: 'pre-wrap',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          }}
        >
          {previewText}
        </pre>
      </div>
    </div>
  );
};
