import React, { useState } from 'react';
import { Copy, MessageSquarePlus, Trash2 } from 'lucide-react';
import { formatQuestionsText } from '../../lib/exporter';
import { generateId } from '../../lib/crypto';
import { Priority, Project, QuestionStatus } from '../../types';

interface QuestionsTabProps {
  project: Project;
  onUpdateProject: (updater: (prev: Project) => Project) => void;
  onNotify: (msg: string) => void;
}

export const QuestionsTab: React.FC<QuestionsTabProps> = ({
  project,
  onUpdateProject,
  onNotify,
}) => {
  const [newQ, setNewQ] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('High');

  const handleCopyAll = async () => {
    await navigator.clipboard.writeText(formatQuestionsText(project));
    onNotify('All clarification questions copied to clipboard!');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim()) return;
    onUpdateProject((prev) => ({
      ...prev,
      questions: [
        {
          id: generateId('q'),
          question: newQ.trim(),
          category: 'general',
          priority: newPriority,
          status: 'pending',
          answer: '',
          source: 'manual',
        },
        ...prev.questions,
      ],
    }));
    setNewQ('');
    onNotify('Question added.');
  };

  const updateQuestion = (
    id: string,
    patch: { question?: string; status?: QuestionStatus; answer?: string; priority?: Priority }
  ) => {
    onUpdateProject((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    }));
  };

  const deleteQuestion = (id: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
    }));
  };

  const answeredCount = project.questions.filter((q) => q.status === 'answered').length;

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title-row">
          <div>
            <h3>Clarification Questions (Feature 7)</h3>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              {answeredCount} of {project.questions.length} answered • Priority questions appear first
            </p>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleCopyAll}
            disabled={project.questions.length === 0}
          >
            <Copy size={14} /> Copy All Questions
          </button>
        </div>

        <form onSubmit={handleAdd} className="inline-row" style={{ marginBottom: 16 }}>
          <input
            className="input"
            style={{ flex: 1 }}
            placeholder="Add a custom clarification question for the client..."
            value={newQ}
            onChange={(e) => setNewQ(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 120 }}
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as Priority)}
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <button type="submit" className="btn btn-secondary">
            <MessageSquarePlus size={15} /> Add
          </button>
        </form>

        {project.questions.length === 0 ? (
          <div className="empty-state">
            <p>No clarification questions yet. Run Requirement Analysis first or add one above.</p>
          </div>
        ) : (
          <div className="stack">
            {project.questions.map((q, index) => (
              <div key={q.id} className="req-card">
                <div className="req-header" style={{ alignItems: 'center' }}>
                  <div className="inline-row">
                    <span style={{ fontWeight: 800, color: 'var(--primary)' }}>Q{index + 1}.</span>
                    <span className={`badge badge-${q.priority.toLowerCase()}`}>{q.priority}</span>
                    <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                      {q.category}
                    </span>
                    {q.source === 'ai' && <span className="badge badge-purple">AI</span>}
                  </div>
                  <div className="inline-row">
                    <select
                      className="select"
                      style={{ width: 125, padding: '5px 8px', fontSize: 12.5 }}
                      value={q.status}
                      onChange={(e) =>
                        updateQuestion(q.id, { status: e.target.value as QuestionStatus })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="asked">Asked Client</option>
                      <option value="answered">Answered</option>
                    </select>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--rose)' }}
                      onClick={() => deleteQuestion(q.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <input
                  className="input"
                  value={q.question}
                  onChange={(e) => updateQuestion(q.id, { question: e.target.value })}
                />

                <input
                  className="input"
                  style={{ background: 'var(--surface-muted)', fontSize: 13 }}
                  placeholder="Record client's answer here (updates status automatically)..."
                  value={q.answer}
                  onChange={(e) =>
                    updateQuestion(q.id, {
                      answer: e.target.value,
                      status: e.target.value.trim() ? 'answered' : q.status,
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
