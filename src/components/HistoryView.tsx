import React, { useState } from 'react';
import { FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { Project } from '../types';

interface HistoryViewProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onNewProject: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  projects,
  onOpenProject,
  onDeleteProject,
  onNewProject,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filtered = projects.filter((p) => {
    const matchesStatus = statusFilter === 'ALL' || p.brief.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (p.brief.title || p.title).toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q) ||
      p.brief.projectType.toLowerCase().includes(q) ||
      p.originalRequest.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleDelete = (p: Project) => {
    const confirmed = window.confirm(
      `Delete project "${p.brief.title || p.title}"? This action cannot be undone.`
    );
    if (confirmed) onDeleteProject(p.id);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Project History</h1>
          <p>All saved projects in your private workspace. Open any project to review, edit, or export.</p>
        </div>
        <button className="btn btn-primary" onClick={onNewProject}>
          <Plus size={16} />
          New Project
        </button>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="inline-row" style={{ gap: 12 }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search by project title, client name, type, or request text..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 180 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="In Review">In Review</option>
            <option value="Approved">Approved</option>
            <option value="Final">Final</option>
          </select>
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <FolderOpen size={36} color="#94a3b8" />
            <h4>{projects.length === 0 ? 'No saved projects yet' : 'No matching projects found'}</h4>
            <p>
              {projects.length === 0
                ? 'Start a new project and save it to build your project history.'
                : 'Try clearing your search query or changing the status filter.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Breakdown</th>
                  <th>Checklist</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const confirmed = p.requirements.filter((r) => r.category === 'confirmed').length;
                  const unclear = p.requirements.filter((r) => r.category === 'unclear').length;
                  const missing = p.missingChecks.filter((m) => m.isMissing).length;
                  const done = p.checklist.filter((c) => c.completed).length;

                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{p.brief.title || p.title}</div>
                        <div className="muted">
                          {p.clientName || 'No client name'} • Budget: {p.brief.budget}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-blue">{p.brief.projectType}</span>
                      </td>
                      <td>
                        <div className="inline-row">
                          <span className="badge badge-confirmed">{confirmed} C</span>
                          <span className="badge badge-unclear">{unclear} U</span>
                          <span className="badge badge-missing">{missing} M</span>
                        </div>
                      </td>
                      <td className="muted">
                        {done} / {p.checklist.length} done
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            p.brief.status === 'Approved' || p.brief.status === 'Final'
                              ? 'badge-approved'
                              : p.brief.status === 'In Review'
                              ? 'badge-blue'
                              : 'badge-neutral'
                          }`}
                        >
                          {p.brief.status}
                        </span>
                      </td>
                      <td className="muted">{new Date(p.updatedAt).toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="inline-row" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => onOpenProject(p.id)}
                          >
                            Open / Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            title="Delete Project"
                            onClick={() => handleDelete(p)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
