import React, { useState } from 'react';
import { CheckSquare, Plus, Save, Trash2 } from 'lucide-react';
import { generateId } from '../../lib/crypto';
import { Priority, Project } from '../../types';

interface ChecklistTabProps {
  project: Project;
  onUpdateProject: (updater: (prev: Project) => Project) => void;
  onSaveProject: () => void;
  onNotify: (msg: string) => void;
}

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  project,
  onUpdateProject,
  onSaveProject,
  onNotify,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('Medium');

  const total = project.checklist.length;
  const completed = project.checklist.filter((c) => c.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onUpdateProject((prev) => ({
      ...prev,
      checklist: [
        ...prev.checklist,
        {
          id: generateId('chk'),
          label: newLabel.trim(),
          completed: false,
          priority: newPriority,
          approved: true,
        },
      ],
    }));
    setNewLabel('');
    onNotify('Approved deliverable added to checklist.');
  };

  const toggleItem = (id: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) =>
        c.id === id ? { ...c, completed: !c.completed } : c
      ),
    }));
  };

  const editItem = (id: string, label: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, label } : c)),
    }));
  };

  const removeItem = (id: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title-row">
          <div>
            <h3>
              <CheckSquare size={18} color="#059669" />
              Deliverables Checklist (Feature 9)
            </h3>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Includes only confirmed / approved deliverables • {completed} of {total} completed ({pct}%)
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onSaveProject}>
            <Save size={14} /> Save Checklist
          </button>
        </div>

        <div className="progress-track" style={{ marginBottom: 18 }}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <form onSubmit={handleAdd} className="inline-row" style={{ marginBottom: 16 }}>
          <input
            className="input"
            style={{ flex: 1 }}
            placeholder="Add client-approved deliverable (e.g., Create Admin Dashboard)..."
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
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
            <Plus size={15} /> Add Deliverable
          </button>
        </form>

        {project.checklist.length === 0 ? (
          <div className="empty-state">
            <p>No confirmed deliverables yet. Analyze a request or add an approved item above.</p>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {project.checklist.map((item) => (
              <div key={item.id} className={`check-item ${item.completed ? 'done' : ''}`}>
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleItem(item.id)}
                />
                <input
                  className="input"
                  style={{
                    flex: 1,
                    border: 'none',
                    background: 'transparent',
                    padding: '4px 6px',
                    fontWeight: 600,
                    textDecoration: item.completed ? 'line-through' : 'none',
                    color: item.completed ? '#065f46' : 'var(--text)',
                  }}
                  value={item.label}
                  onChange={(e) => editItem(item.id, e.target.value)}
                />
                <span className={`badge badge-${item.priority.toLowerCase()}`}>
                  {item.priority}
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--rose)' }}
                  onClick={() => removeItem(item.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
