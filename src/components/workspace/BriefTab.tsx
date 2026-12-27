import React, { useState } from 'react';
import { CheckCircle2, FileEdit, Plus, Save, Trash2 } from 'lucide-react';
import { generateId } from '../../lib/crypto';
import { BriefStatus, Priority, Project, ProjectType } from '../../types';

interface BriefTabProps {
  project: Project;
  onUpdateProject: (updater: (prev: Project) => Project) => void;
  onSaveProject: () => void;
  onNotify: (msg: string) => void;
}

const PROJECT_TYPES: ProjectType[] = [
  'E-commerce Website',
  'Website',
  'Web Application',
  'Mobile App',
  'Portfolio Website',
  'Restaurant Website',
  'Booking Application',
  'Dashboard / Admin Panel',
  'SaaS Platform',
  'Custom Software Project',
];

export const BriefTab: React.FC<BriefTabProps> = ({
  project,
  onUpdateProject,
  onSaveProject,
  onNotify,
}) => {
  const [newReqTitle, setNewReqTitle] = useState('');

  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  const missing = project.missingChecks.filter((m) => m.isMissing);

  const patchBrief = (patch: Partial<Project['brief']>) => {
    onUpdateProject((prev) => ({
      ...prev,
      title: patch.title !== undefined ? patch.title : prev.title,
      projectType: patch.projectType !== undefined ? patch.projectType : prev.projectType,
      brief: {
        ...prev.brief,
        ...patch,
        lastEditedAt: new Date().toISOString(),
      },
    }));
  };

  const addQuickConfirmed = () => {
    if (!newReqTitle.trim()) return;
    const reqId = generateId('req');
    onUpdateProject((prev) => ({
      ...prev,
      requirements: [
        ...prev.requirements,
        {
          id: reqId,
          title: newReqTitle.trim(),
          description: 'Added during brief editing.',
          category: 'confirmed',
          priority: 'Medium' as Priority,
          evidenceQuote: '',
          evidenceStatus: 'corrected',
          humanVerified: true,
          source: 'manual',
          includeInChecklist: true,
        },
      ],
      checklist: [
        ...prev.checklist,
        {
          id: generateId('chk'),
          label: newReqTitle.trim(),
          completed: false,
          priority: 'Medium',
          requirementId: reqId,
          approved: true,
        },
      ],
    }));
    setNewReqTitle('');
    onNotify('Confirmed requirement added to brief & checklist.');
  };

  const updateReqTitle = (id: string, title: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) => (r.id === id ? { ...r, title } : r)),
      checklist: prev.checklist.map((c) => (c.requirementId === id ? { ...c, label: title } : c)),
    }));
  };

  const removeReq = (id: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.filter((r) => r.id !== id),
      checklist: prev.checklist.filter((c) => c.requirementId !== id),
    }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title-row">
          <h3>
            <FileEdit size={18} color="#2563eb" />
            Editable Project Brief (Features 6 & 8)
          </h3>
          <div className="inline-row">
            <select
              className="select"
              style={{ width: 140, padding: '6px 10px', fontSize: 13 }}
              value={project.brief.status}
              onChange={(e) => patchBrief({ status: e.target.value as BriefStatus })}
            >
              <option value="Draft">Draft</option>
              <option value="In Review">In Review</option>
              <option value="Approved">Approved</option>
              <option value="Final">Final</option>
            </select>
            <button className="btn btn-primary btn-sm" onClick={onSaveProject}>
              <Save size={14} /> Save Brief Changes
            </button>
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Project Title</label>
            <input
              className="input"
              value={project.brief.title}
              onChange={(e) => patchBrief({ title: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Project Type</label>
            <select
              className="select"
              value={project.brief.projectType}
              onChange={(e) => patchBrief({ projectType: e.target.value as ProjectType })}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label>Project Overview / Description</label>
          <textarea
            className="textarea"
            style={{ minHeight: 96 }}
            value={project.brief.overview}
            onChange={(e) => patchBrief({ overview: e.target.value })}
            placeholder="Write a clear summary of the project goals and scope..."
          />
        </div>

        <div className="three-col">
          <div className="field">
            <label>Budget</label>
            <input
              className="input"
              value={project.brief.budget}
              onChange={(e) => patchBrief({ budget: e.target.value })}
              placeholder="e.g., ₹50,000 or To Be Confirmed"
            />
          </div>
          <div className="field">
            <label>Deadline</label>
            <input
              className="input"
              value={project.brief.deadline}
              onChange={(e) => patchBrief({ deadline: e.target.value })}
              placeholder="e.g., 15 March 2027 or To Be Confirmed"
            />
          </div>
          <div className="field">
            <label>Content Ownership</label>
            <input
              className="input"
              value={project.brief.contentOwner}
              onChange={(e) => patchBrief({ contentOwner: e.target.value })}
              placeholder="Client / Developer / To Be Confirmed"
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Project Scope</label>
            <input
              className="input"
              value={project.brief.scope}
              onChange={(e) => patchBrief({ scope: e.target.value })}
              placeholder="e.g., 5 pages + admin panel"
            />
          </div>
          <div className="field">
            <label>Acceptance Criteria</label>
            <input
              className="input"
              value={project.brief.acceptanceCriteria}
              onChange={(e) => patchBrief({ acceptanceCriteria: e.target.value })}
              placeholder="When is the project considered complete?"
            />
          </div>
        </div>

        {/* Re-review toggle before approval */}
        <div
          className={`alert ${
            project.brief.reviewedBeforeApproval ? 'alert-success' : 'alert-info'
          }`}
          style={{ alignItems: 'center', marginBottom: 0 }}
        >
          <input
            id="re-review-check"
            type="checkbox"
            checked={project.brief.reviewedBeforeApproval}
            onChange={(e) =>
              patchBrief({ reviewedBeforeApproval: e.target.checked })
            }
            style={{ width: 17, height: 17, accentColor: '#059669' }}
          />
          <label htmlFor="re-review-check" style={{ cursor: 'pointer', fontWeight: 600 }}>
            Re-Reviewed before Final Approval (Human Confirmation)
          </label>
        </div>
      </div>

      {/* Structured Sections inside the Brief */}
      <div className="two-col">
        <div className="card">
          <div className="card-title-row">
            <h3>
              <CheckCircle2 size={17} color="#059669" />
              Confirmed Features ({confirmed.length})
            </h3>
          </div>
          <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
            {confirmed.length === 0 ? (
              <p className="muted">No confirmed features yet.</p>
            ) : (
              confirmed.map((r) => (
                <div key={r.id} className="inline-row" style={{ gap: 8 }}>
                  <input
                    className="input"
                    style={{ flex: 1, padding: '7px 10px', fontSize: 13.5 }}
                    value={r.title}
                    onChange={(e) => updateReqTitle(r.id, e.target.value)}
                  />
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--rose)' }}
                    onClick={() => removeReq(r.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
          <div className="inline-row">
            <input
              className="input"
              style={{ flex: 1, padding: '7px 10px', fontSize: 13 }}
              placeholder="Add another confirmed requirement..."
              value={newReqTitle}
              onChange={(e) => setNewReqTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addQuickConfirmed();
                }
              }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={addQuickConfirmed}>
              <Plus size={14} /> Add
            </button>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>Unclear Requirements ({unclear.length})</h3>
            {unclear.length === 0 ? (
              <p className="muted">No unclear requirements.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7 }}>
                {unclear.map((u) => (
                  <li key={u.id}>
                    <strong>{u.title}</strong> — <span className="muted">"{u.evidenceQuote}"</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>Missing Information ({missing.length})</h3>
            {missing.length === 0 ? (
              <p className="muted">All key details are provided.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7 }}>
                {missing.map((m) => (
                  <li key={m.id}>
                    <strong>{m.label}:</strong> {m.value}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
