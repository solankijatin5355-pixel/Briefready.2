import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  HelpCircle,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { verifyEvidenceAgainstText } from '../../lib/analyzer';
import { generateId } from '../../lib/crypto';
import {
  MissingFieldCheck,
  Priority,
  Project,
  RequirementItem,
  UnclearReviewStatus,
} from '../../types';
import { HighlightText } from '../HighlightText';

interface RequirementsTabProps {
  project: Project;
  onUpdateProject: (updater: (prev: Project) => Project) => void;
  onNotify: (msg: string) => void;
}

type SubFilter = 'all' | 'confirmed' | 'unclear' | 'missing' | 'evidence';

export const RequirementsTab: React.FC<RequirementsTabProps> = ({
  project,
  onUpdateProject,
  onNotify,
}) => {
  const [filter, setFilter] = useState<SubFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    description: string;
    evidenceQuote: string;
    priority: Priority;
  }>({ title: '', description: '', evidenceQuote: '', priority: 'Medium' });

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'confirmed' | 'unclear'>('confirmed');
  const [newPriority, setNewPriority] = useState<Priority>('Medium');
  const [newQuote, setNewQuote] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const confirmed = project.requirements.filter((r) => r.category === 'confirmed');
  const unclear = project.requirements.filter((r) => r.category === 'unclear');
  const missing = project.missingChecks;

  const allConfirmedTerms = confirmed.map((r) => r.evidenceQuote).filter(Boolean);
  const allVagueTerms = unclear
    .flatMap((r) => [...(r.vagueTerms || []), r.evidenceQuote])
    .filter(Boolean);

  const startEdit = (item: RequirementItem) => {
    setEditingId(item.id);
    setEditDraft({
      title: item.title,
      description: item.description,
      evidenceQuote: item.evidenceQuote,
      priority: item.priority,
    });
  };

  const saveEdit = (itemId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) => {
        if (r.id !== itemId) return r;
        const verified = verifyEvidenceAgainstText(
          prev.originalRequest,
          editDraft.evidenceQuote,
          editDraft.title
        );
        return {
          ...r,
          title: editDraft.title.trim() || r.title,
          description: editDraft.description.trim(),
          evidenceQuote: editDraft.evidenceQuote.trim(),
          evidenceSentence: verified.sentence,
          evidenceStatus: verified.status === 'verified' ? 'corrected' : verified.status,
          priority: editDraft.priority,
        };
      }),
    }));
    setEditingId(null);
    onNotify('Requirement updated and re-verified against original text.');
  };

  const toggleHumanVerify = (itemId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === itemId ? { ...r, humanVerified: !r.humanVerified } : r
      ),
    }));
  };

  const updatePriority = (itemId: string, priority: Priority) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === itemId ? { ...r, priority } : r
      ),
      checklist: prev.checklist.map((c) =>
        c.requirementId === itemId ? { ...c, priority } : c
      ),
    }));
  };

  const updateUnclearStatus = (itemId: string, reviewStatus: UnclearReviewStatus) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === itemId ? { ...r, reviewStatus } : r
      ),
    }));
  };

  const promoteUnclearToConfirmed = (itemId: string) => {
    onUpdateProject((prev) => {
      const target = prev.requirements.find((r) => r.id === itemId);
      if (!target) return prev;
      const updatedReqs = prev.requirements.map((r) =>
        r.id === itemId
          ? {
              ...r,
              category: 'confirmed' as const,
              reviewStatus: 'resolved' as const,
              includeInChecklist: true,
              humanVerified: true,
            }
          : r
      );
      const existsInChecklist = prev.checklist.some((c) => c.requirementId === itemId);
      const nextChecklist = existsInChecklist
        ? prev.checklist
        : [
            ...prev.checklist,
            {
              id: generateId('chk'),
              label: target.title,
              completed: false,
              priority: target.priority,
              requirementId: itemId,
              approved: true,
            },
          ];
      return { ...prev, requirements: updatedReqs, checklist: nextChecklist };
    });
    onNotify('Moved to Confirmed Requirements & added to Deliverables Checklist.');
  };

  const deleteRequirement = (itemId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      requirements: prev.requirements.filter((r) => r.id !== itemId),
      checklist: prev.checklist.filter((c) => c.requirementId !== itemId),
    }));
  };

  const toggleIncludeInChecklist = (itemId: string) => {
    onUpdateProject((prev) => {
      const target = prev.requirements.find((r) => r.id === itemId);
      if (!target) return prev;
      const nextInclude = target.includeInChecklist === false ? true : false;
      const nextChecklist = nextInclude
        ? prev.checklist.some((c) => c.requirementId === itemId)
          ? prev.checklist
          : [
              ...prev.checklist,
              {
                id: generateId('chk'),
                label: target.title,
                completed: false,
                priority: target.priority,
                requirementId: itemId,
                approved: true,
              },
            ]
        : prev.checklist.filter((c) => c.requirementId !== itemId);

      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === itemId ? { ...r, includeInChecklist: nextInclude } : r
        ),
        checklist: nextChecklist,
      };
    });
  };

  const addRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const verified = verifyEvidenceAgainstText(
      project.originalRequest,
      newQuote,
      newTitle
    );
    const id = generateId('req');
    const item: RequirementItem = {
      id,
      title: newTitle.trim(),
      description:
        newCategory === 'confirmed'
          ? 'Manually added confirmed requirement.'
          : 'Manually flagged unclear requirement.',
      category: newCategory,
      priority: newPriority,
      evidenceQuote: newQuote.trim(),
      evidenceSentence: verified.sentence,
      evidenceStatus: newQuote.trim() ? verified.status : 'unverified',
      humanVerified: newCategory === 'confirmed',
      source: 'manual',
      reviewStatus: newCategory === 'unclear' ? 'open' : undefined,
      includeInChecklist: newCategory === 'confirmed',
    };

    onUpdateProject((prev) => ({
      ...prev,
      requirements: [item, ...prev.requirements],
      checklist:
        newCategory === 'confirmed'
          ? [
              ...prev.checklist,
              {
                id: generateId('chk'),
                label: item.title,
                completed: false,
                priority: item.priority,
                requirementId: id,
                approved: true,
              },
            ]
          : prev.checklist,
    }));
    setNewTitle('');
    setNewQuote('');
    setShowAddForm(false);
    onNotify('Requirement added!');
  };

  const updateMissingField = (m: MissingFieldCheck, value: string) => {
    const clean = value.trim() || 'To Be Confirmed';
    const stillMissing = clean.toLowerCase() === 'to be confirmed';
    onUpdateProject((prev) => {
      const nextBrief = { ...prev.brief };
      if (m.field === 'Budget') nextBrief.budget = clean;
      if (m.field === 'Deadline') nextBrief.deadline = clean;
      if (m.field === 'Scope') nextBrief.scope = clean;
      if (m.field === 'Content Ownership') nextBrief.contentOwner = clean;
      if (m.field === 'Acceptance Criteria') nextBrief.acceptanceCriteria = clean;
      return {
        ...prev,
        missingChecks: prev.missingChecks.map((item) =>
          item.id === m.id ? { ...item, value: clean, isMissing: stillMissing } : item
        ),
        brief: nextBrief,
      };
    });
  };

  const renderPriorityBadge = (p: Priority) => (
    <span className={`badge badge-${p.toLowerCase()}`}>{p} Priority</span>
  );

  const renderEvidenceBadge = (item: RequirementItem) => {
    if (item.evidenceStatus === 'verified' || item.evidenceStatus === 'corrected') {
      return (
        <span className="badge badge-verified">
          <ShieldCheck size={12} />
          {item.evidenceStatus === 'corrected' ? 'Corrected & Verified' : 'Quote Matched'}
        </span>
      );
    }
    if (item.evidenceStatus === 'flagged') {
      return (
        <span className="badge badge-flagged">
          <ShieldAlert size={12} />
          Needs Context Review
        </span>
      );
    }
    return (
      <span className="badge badge-unverified">
        <HelpCircle size={12} />
        Unverified
      </span>
    );
  };

  const renderRequirementCard = (item: RequirementItem) => {
    const isEditing = editingId === item.id;
    return (
      <div key={item.id} className={`req-card ${item.category}`}>
        {isEditing ? (
          <div className="stack" style={{ gap: 10 }}>
            <div className="two-col">
              <input
                className="input"
                value={editDraft.title}
                onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="Requirement title"
              />
              <select
                className="select"
                value={editDraft.priority}
                onChange={(e) =>
                  setEditDraft((d) => ({ ...d, priority: e.target.value as Priority }))
                }
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
            <input
              className="input"
              value={editDraft.description}
              onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
              placeholder="Description"
            />
            <input
              className="input"
              value={editDraft.evidenceQuote}
              onChange={(e) => setEditDraft((d) => ({ ...d, evidenceQuote: e.target.value }))}
              placeholder="Exact quote from client's original request"
            />
            <div className="inline-row">
              <button className="btn btn-primary btn-sm" onClick={() => saveEdit(item.id)}>
                Save & Re-Verify Evidence
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="req-header">
              <div>
                <div className="inline-row" style={{ marginBottom: 4 }}>
                  <span className="req-title">{item.title}</span>
                  {item.isSecurityRelated && (
                    <span className="badge badge-flagged">
                      <Lock size={11} /> Security
                    </span>
                  )}
                  {item.isDeadlineRelated && (
                    <span className="badge badge-unclear">Deadline</span>
                  )}
                  {item.source === 'ai' && <span className="badge badge-purple">AI</span>}
                </div>
                <p className="req-desc">{item.description}</p>
              </div>
              <div className="inline-row">
                {renderPriorityBadge(item.priority)}
                {renderEvidenceBadge(item)}
              </div>
            </div>

            {/* Feature 5: Evidence Quote & Sentence Context */}
            <div className="evidence-box">
              <strong>Original Evidence:</strong>{' '}
              {item.evidenceQuote ? (
                <span>
                  "<mark className={item.category === 'unclear' ? 'hl-vague' : 'hl-confirmed'}>
                    {item.evidenceQuote}
                  </mark>"
                </span>
              ) : (
                <span className="muted">No source quote linked yet.</span>
              )}
              {item.evidenceSentence && (
                <div style={{ marginTop: 4, fontSize: 12.5 }}>
                  <span className="muted">Context sentence: </span>
                  <HighlightText
                    text={item.evidenceSentence}
                    terms={item.evidenceQuote ? [item.evidenceQuote] : []}
                    className={item.category === 'unclear' ? 'hl-vague' : 'hl-evidence'}
                  />
                </div>
              )}
              {item.category === 'unclear' && item.clarificationSuggestion && (
                <div style={{ marginTop: 6, color: '#92400e', fontSize: 12.5 }}>
                  <strong>Clarification Suggestion:</strong> {item.clarificationSuggestion}
                </div>
              )}
            </div>

            {/* Controls row */}
            <div className="inline-row" style={{ justifyContent: 'space-between', marginTop: 2 }}>
              <div className="inline-row">
                <select
                  className="select"
                  style={{ width: 120, padding: '5px 8px', fontSize: 12.5 }}
                  value={item.priority}
                  onChange={(e) => updatePriority(item.id, e.target.value as Priority)}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                <button
                  type="button"
                  className={`btn btn-sm ${item.humanVerified ? 'btn-success' : 'btn-secondary'}`}
                  onClick={() => toggleHumanVerify(item.id)}
                >
                  <CheckCircle2 size={13} />
                  {item.humanVerified ? 'Verified by You' : 'Verify Requirement'}
                </button>

                {item.category === 'confirmed' && (
                  <label className="inline-row muted" style={{ fontSize: 12.5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={item.includeInChecklist !== false}
                      onChange={() => toggleIncludeInChecklist(item.id)}
                    />
                    In Checklist
                  </label>
                )}

                {item.category === 'unclear' && (
                  <>
                    <select
                      className="select"
                      style={{ width: 130, padding: '5px 8px', fontSize: 12.5 }}
                      value={item.reviewStatus || 'open'}
                      onChange={(e) =>
                        updateUnclearStatus(item.id, e.target.value as UnclearReviewStatus)
                      }
                    >
                      <option value="open">Open</option>
                      <option value="clarified">Clarified</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => promoteUnclearToConfirmed(item.id)}
                    >
                      Mark Confirmed
                    </button>
                  </>
                )}
              </div>

              <div className="inline-row">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => startEdit(item)}
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--rose)' }}
                  onClick={() => deleteRequirement(item.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  if (project.requirements.length === 0 && project.missingChecks.length === 0) {
    return (
      <div className="card empty-state">
        <HelpCircle size={36} color="#94a3b8" />
        <h4>No analysis results yet</h4>
        <p>Go to the Input & Upload tab and click "Analyze Requirements" to extract findings.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      {/* Filter & Add Toolbar */}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <div className="inline-row">
            <button
              className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`btn btn-sm ${filter === 'confirmed' ? 'btn-success' : 'btn-secondary'}`}
              onClick={() => setFilter('confirmed')}
            >
              Confirmed ({confirmed.length})
            </button>
            <button
              className={`btn btn-sm ${filter === 'unclear' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('unclear')}
            >
              Unclear ({unclear.length})
            </button>
            <button
              className={`btn btn-sm ${filter === 'missing' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('missing')}
            >
              Missing ({missing.filter((m) => m.isMissing).length})
            </button>
            <button
              className={`btn btn-sm ${filter === 'evidence' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('evidence')}
            >
              Evidence Highlighter
            </button>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowAddForm((s) => !s)}
          >
            <Plus size={14} /> Add Requirement
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={addRequirement}
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div className="three-col">
              <input
                className="input"
                placeholder="Requirement title *"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <select
                className="select"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as 'confirmed' | 'unclear')}
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
              </select>
              <select
                className="select"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Priority)}
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
            <div className="inline-row" style={{ marginTop: 10 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Optional exact quote from original client request"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Save Item
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Feature 5: Full Original Request Evidence Highlighter */}
      {(filter === 'all' || filter === 'evidence') && (
        <div className="card">
          <div className="card-title-row">
            <h3>
              <ShieldCheck size={18} color="#2563eb" />
              Original Request — Live Evidence & Vague Word Highlighting
            </h3>
            <div className="inline-row">
              <span className="badge badge-confirmed">Green = Confirmed Evidence</span>
              <span className="badge badge-unclear">Amber = Vague / Unclear Term</span>
            </div>
          </div>
          <div
            className="evidence-box"
            style={{ background: '#fff', fontSize: 14, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}
          >
            <HighlightText
              text={project.originalRequest}
              terms={allVagueTerms}
              className="hl-vague"
            />
            {allConfirmedTerms.length > 0 && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
                <span className="muted" style={{ display: 'block', marginBottom: 4 }}>
                  Matched Confirmed Keywords:
                </span>
                <div className="inline-row">
                  {Array.from(new Set(allConfirmedTerms)).map((t) => (
                    <mark key={t} className="hl-confirmed" style={{ fontSize: 12.5 }}>
                      {t}
                    </mark>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feature 2: Confirmed Requirements */}
      {(filter === 'all' || filter === 'confirmed') && (
        <div className="card">
          <div className="card-title-row">
            <h3>
              <CheckCircle2 size={18} color="#059669" />
              Confirmed Requirements ({confirmed.length})
            </h3>
            <span className="muted">Sorted by priority (High → Medium → Low)</span>
          </div>
          {confirmed.length === 0 ? (
            <p className="muted">No confirmed requirements yet.</p>
          ) : (
            <div className="stack">{confirmed.map(renderRequirementCard)}</div>
          )}
        </div>
      )}

      {/* Feature 3: Unclear Requirements */}
      {(filter === 'all' || filter === 'unclear') && (
        <div className="card">
          <div className="card-title-row">
            <h3>
              <AlertTriangle size={18} color="#d97706" />
              Unclear Requirements ({unclear.length})
            </h3>
            <span className="muted">Ambiguous or incomplete statements requiring clarification</span>
          </div>
          {unclear.length === 0 ? (
            <p className="muted">No ambiguous terms flagged in this request.</p>
          ) : (
            <div className="stack">{unclear.map(renderRequirementCard)}</div>
          )}
        </div>
      )}

      {/* Feature 4: Missing Requirements Detection */}
      {(filter === 'all' || filter === 'missing') && (
        <div className="card">
          <div className="card-title-row">
            <h3>
              <HelpCircle size={18} color="#dc2626" />
              Missing Requirements Check ({missing.filter((m) => m.isMissing).length} missing)
            </h3>
            <span className="muted">Update any field once the client confirms it</span>
          </div>
          <div className="two-col">
            {missing.map((m) => (
              <div
                key={m.id}
                className={`req-card ${m.isMissing ? 'missing' : 'confirmed'}`}
              >
                <div className="req-header">
                  <span className="req-title">{m.label}</span>
                  <div className="inline-row">
                    {renderPriorityBadge(m.priority)}
                    <span className={`badge ${m.isMissing ? 'badge-missing' : 'badge-confirmed'}`}>
                      {m.isMissing ? 'To Be Confirmed' : 'Provided'}
                    </span>
                  </div>
                </div>
                <p className="req-desc">{m.reason}</p>
                <input
                  className="input"
                  style={{ padding: '7px 10px', fontSize: 13 }}
                  value={m.value}
                  onChange={(e) => updateMissingField(m, e.target.value)}
                  placeholder="Enter confirmed value or keep 'To Be Confirmed'"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
