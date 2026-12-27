import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  HelpCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Project, PublicUser } from '../types';

interface DashboardViewProps {
  user: PublicUser;
  projects: Project[];
  onNewProject: (sampleText?: string, sampleClient?: string) => void;
  onOpenProject: (projectId: string) => void;
  onViewHistory: () => void;
}

const SAMPLE_PROMPTS = [
  {
    label: 'E-commerce Website',
    client: 'Sharma Retail',
    text: 'I need an e-commerce website with login and payment gateway. Customers should be able to browse products, search and filter items, and track their orders. Also build an admin dashboard to manage orders and inventory.',
  },
  {
    label: 'Modern Website ASAP',
    client: 'Apex Studio',
    text: 'Build a modern website ASAP with a contact form and simple portfolio gallery. Make it attractive and user-friendly, responsive on all devices, etc.',
  },
  {
    label: 'Restaurant Booking App',
    client: 'Spice Garden',
    text: 'We need a restaurant website with table booking, online menu showcase, and WhatsApp notifications. Budget is ₹50,000 and we will provide the content and photos. Target launch within 4 weeks.',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  projects,
  onNewProject,
  onOpenProject,
  onViewHistory,
}) => {
  const totalConfirmed = projects.reduce(
    (sum, p) => sum + p.requirements.filter((r) => r.category === 'confirmed').length,
    0
  );
  const totalUnclear = projects.reduce(
    (sum, p) => sum + p.requirements.filter((r) => r.category === 'unclear').length,
    0
  );
  const totalMissing = projects.reduce(
    (sum, p) => sum + p.missingChecks.filter((m) => m.isMissing).length,
    0
  );

  const recentProjects = projects.slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {user.name.split(' ')[0]}</h1>
          <p>Overview of your analyzed client requests, requirements, and project briefs.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={onViewHistory}>
            View All History
          </button>
          <button className="btn btn-primary" onClick={() => onNewProject()}>
            <Plus size={16} />
            New Project
          </button>
        </div>
      </div>

      {/* Feature 17: KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Projects</span>
            <span className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <FolderKanban size={18} />
            </span>
          </div>
          <div className="kpi-value">{projects.length}</div>
          <div className="muted">Saved in your workspace</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Confirmed Requirements</span>
            <span className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {totalConfirmed}
          </div>
          <div className="muted">Explicitly requested items</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Unclear Requirements</span>
            <span className="kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <AlertTriangle size={18} />
            </span>
          </div>
          <div className="kpi-value" style={{ color: '#d97706' }}>
            {totalUnclear}
          </div>
          <div className="muted">Vague terms to clarify</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Missing Details</span>
            <span className="kpi-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
              <HelpCircle size={18} />
            </span>
          </div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>
            {totalMissing}
          </div>
          <div className="muted">Fields marked To Be Confirmed</div>
        </div>
      </div>

      {/* Quick Start Templates */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title-row">
          <h3>
            <Sparkles size={18} color="#2563eb" />
            Quick Start — Try a Sample Client Request
          </h3>
          <span className="muted">One click opens a pre-filled project ready to analyze</span>
        </div>
        <div className="three-col">
          {SAMPLE_PROMPTS.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => onNewProject(tpl.text, tpl.client)}
              style={{
                textAlign: 'left',
                border: '1px solid var(--border)',
                background: 'var(--surface-muted)',
                borderRadius: 10,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
                {tpl.label}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                  lineHeight: 1.45,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                "{tpl.text}"
              </div>
              <span
                style={{
                  marginTop: 'auto',
                  color: 'var(--primary)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                Use Sample <ArrowRight size={13} />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Projects */}
      <div className="card">
        <div className="card-title-row">
          <h3>Recent Projects</h3>
          {projects.length > 0 && (
            <button className="link-btn" onClick={onViewHistory}>
              See all ({projects.length}) →
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <div className="empty-state">
            <FolderKanban size={36} color="#94a3b8" />
            <h4>No projects yet</h4>
            <p>Create your first project or try a sample request above to run requirement analysis.</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={() => onNewProject()}
            >
              <Plus size={16} />
              Create First Project
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project Title</th>
                  <th>Type</th>
                  <th>Confirmed / Unclear / Missing</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentProjects.map((p) => {
                  const c = p.requirements.filter((r) => r.category === 'confirmed').length;
                  const u = p.requirements.filter((r) => r.category === 'unclear').length;
                  const m = p.missingChecks.filter((x) => x.isMissing).length;
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{p.brief.title || p.title}</div>
                        {p.clientName && <div className="muted">{p.clientName}</div>}
                      </td>
                      <td>
                        <span className="badge badge-blue">{p.brief.projectType}</span>
                      </td>
                      <td>
                        <div className="inline-row">
                          <span className="badge badge-confirmed">{c} Confirmed</span>
                          <span className="badge badge-unclear">{u} Unclear</span>
                          <span className="badge badge-missing">{m} Missing</span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            p.brief.status === 'Approved' || p.brief.status === 'Final'
                              ? 'badge-approved'
                              : 'badge-neutral'
                          }`}
                        >
                          {p.brief.status}
                        </span>
                      </td>
                      <td className="muted">{new Date(p.updatedAt).toLocaleDateString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenProject(p.id)}
                        >
                          Open
                        </button>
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
