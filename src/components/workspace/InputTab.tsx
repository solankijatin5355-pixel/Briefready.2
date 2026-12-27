import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  FileText,
  FileUp,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  extractTextFromDocx,
  extractTextFromPdf,
  formatBytes,
} from '../../lib/documentParser';
import { AIProviderSettings, Project } from '../../types';

interface InputTabProps {
  project: Project;
  aiSettings?: AIProviderSettings;
  analyzing: boolean;
  onUpdateProject: (updater: (prev: Project) => Project) => void;
  onAnalyze: (textOverride?: string) => void;
  onNotify: (msg: string) => void;
}

export const InputTab: React.FC<InputTabProps> = ({
  project,
  aiSettings,
  analyzing,
  onUpdateProject,
  onAnalyze,
  onNotify,
}) => {
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const docxInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<'pdf' | 'docx' | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

  const handleFileExtract = async (file: File, type: 'pdf' | 'docx') => {
    setUploadError(null);
    setUploadingType(type);
    try {
      const result =
        type === 'pdf'
          ? await extractTextFromPdf(file)
          : await extractTextFromDocx(file);

      setPreviewText(result.text);
      onUpdateProject((prev) => ({
        ...prev,
        originalRequest: result.text,
        uploadedDoc: result.meta,
        title:
          prev.title === 'Untitled Project'
            ? file.name.replace(/\.(pdf|docx)$/i, '').replace(/[_-]+/g, ' ')
            : prev.title,
      }));
      onNotify(`${type.toUpperCase()} extracted successfully! Click Analyze to extract requirements.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File extraction failed.');
    } finally {
      setUploadingType(null);
    }
  };

  const hasAnalyzed = Boolean(project.analysisMeta);
  const aiReady = Boolean(aiSettings?.enabled && aiSettings?.apiKey?.trim());

  return (
    <div className="stack">
      {/* Meta Info Bar */}
      <div className="card">
        <div className="two-col">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Project Title</label>
            <input
              className="input"
              placeholder="e.g., E-commerce Website"
              value={project.title}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  title: e.target.value,
                  brief: { ...prev.brief, title: e.target.value },
                }))
              }
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Client Name (optional)</label>
            <input
              className="input"
              placeholder="e.g., Sharma Retail"
              value={project.clientName}
              onChange={(e) =>
                onUpdateProject((prev) => ({ ...prev, clientName: e.target.value }))
              }
            />
          </div>
        </div>
      </div>

      {/* Feature 1: Client Request Text Input */}
      <div className="card">
        <div className="card-title-row">
          <h3>
            <FileText size={18} color="#2563eb" />
            Client Request Input (Feature 1)
          </h3>
          <div className="inline-row">
            <span className="badge badge-purple">
              <Bot size={12} />
              {aiReady ? `AI: ${aiSettings?.provider.toUpperCase()}` : 'Rules-Based Engine'}
            </span>
            {hasAnalyzed && (
              <span className="badge badge-blue">
                Detected: {project.projectType}
              </span>
            )}
          </div>
        </div>

        <div className="field">
          <label>
            Paste or type the client's original requirement message (English, Hindi, or Hinglish)
          </label>
          <textarea
            className="textarea"
            style={{ minHeight: 170 }}
            placeholder='Example: "I need an e-commerce website with login and payment gateway. Make it modern and finish ASAP."'
            value={project.originalRequest}
            onChange={(e) =>
              onUpdateProject((prev) => ({ ...prev, originalRequest: e.target.value }))
            }
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 4,
            }}
          >
            <span className="muted">
              Original text is preserved securely for Evidence Verification •{' '}
              {project.originalRequest.length} characters
            </span>
            <div className="inline-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    originalRequest:
                      'I need an e-commerce website with login and payment gateway. Build a modern website ASAP with an admin dashboard.',
                  }))
                }
              >
                Load Example
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={analyzing || !project.originalRequest.trim()}
                onClick={() => onAnalyze()}
              >
                {analyzing ? (
                  <>
                    <RefreshCw size={16} className="spin" />
                    Analyzing...
                  </>
                ) : hasAnalyzed ? (
                  <>
                    <RefreshCw size={16} />
                    Re-Analyze Request
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Analyze Requirements
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {project.analysisMeta?.fallbackUsed && (
          <div className="alert alert-warning" style={{ marginBottom: 0 }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>AI Fallback Used:</strong> {project.analysisMeta.confidenceNote}
            </div>
          </div>
        )}
      </div>

      {/* Features 11 & 12: PDF & DOCX Upload */}
      <div className="card">
        <div className="card-title-row">
          <h3>
            <Upload size={18} color="#059669" />
            Upload Client Document (PDF / DOCX)
          </h3>
          <span className="muted">Max file size: 10 MB</span>
        </div>

        {uploadError && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{uploadError}</span>
          </div>
        )}

        <div className="two-col">
          {/* PDF Upload */}
          <div>
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileExtract(file, 'pdf');
                e.target.value = '';
              }}
            />
            <div
              className="dropzone"
              onClick={() => pdfInputRef.current?.click()}
            >
              <FileUp size={28} color="#dc2626" />
              <div style={{ fontWeight: 700, marginTop: 8 }}>
                {uploadingType === 'pdf' ? 'Extracting PDF...' : 'Upload PDF Document (Feature 11)'}
              </div>
              <p>Click to select a .pdf requirement file</p>
              <p style={{ fontSize: 11.5, marginTop: 4 }}>
                Note: Scanned/image PDFs require OCR to extract text.
              </p>
            </div>
          </div>

          {/* DOCX Upload */}
          <div>
            <input
              ref={docxInputRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileExtract(file, 'docx');
                e.target.value = '';
              }}
            />
            <div
              className="dropzone"
              onClick={() => docxInputRef.current?.click()}
            >
              <FileUp size={28} color="#2563eb" />
              <div style={{ fontWeight: 700, marginTop: 8 }}>
                {uploadingType === 'docx' ? 'Extracting DOCX...' : 'Upload Word DOCX (Feature 12)'}
              </div>
              <p>Click to select a .docx Microsoft Word document</p>
              <p style={{ fontSize: 11.5, marginTop: 4 }}>
                Extracts raw text for preview & requirement analysis.
              </p>
            </div>
          </div>
        </div>

        {/* Uploaded Document Meta & Preview */}
        {project.uploadedDoc && (
          <div className="evidence-box" style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <strong>
                Uploaded: {project.uploadedDoc.fileName}{' '}
                <span className="badge badge-blue">{project.uploadedDoc.fileType.toUpperCase()}</span>
              </strong>
              <span className="muted">
                {formatBytes(project.uploadedDoc.fileSize)} •{' '}
                {project.uploadedDoc.extractedCharCount} chars
                {project.uploadedDoc.pageCount ? ` • ${project.uploadedDoc.pageCount} page(s)` : ''}
              </span>
            </div>
            {previewText && (
              <div
                style={{
                  marginTop: 8,
                  maxHeight: 120,
                  overflowY: 'auto',
                  background: '#fff',
                  padding: 10,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  whiteSpace: 'pre-wrap',
                  fontSize: 12.5,
                }}
              >
                {previewText.slice(0, 1200)}
                {previewText.length > 1200 ? '...' : ''}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
