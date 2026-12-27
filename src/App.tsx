import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { getCurrentUser, logoutUser } from './lib/auth';
import {
  createEmptyProject,
  deleteProject,
  loadUserProjects,
  upsertProject,
} from './lib/storage';
import { Project, PublicUser } from './types';

type AppRoute = 'dashboard' | 'workspace' | 'history' | 'profile';

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(() => getCurrentUser());
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setProjects(loadUserProjects(user.id));
    } else {
      setProjects([]);
      setActiveProject(null);
    }
  }, [user?.id]);

  const notify = (msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __brToast?: number }).__brToast);
    (window as unknown as { __brToast?: number }).__brToast = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  const handleAuthenticated = (authUser: PublicUser) => {
    setUser(authUser);
    setRoute('dashboard');
    notify(`Welcome, ${authUser.name}!`);
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setRoute('dashboard');
    setActiveProject(null);
  };

  const handleNewProject = (sampleText?: string, sampleClient?: string) => {
    if (!user) return;
    const draft = createEmptyProject(user.id);
    if (sampleText) {
      draft.originalRequest = sampleText;
      draft.clientName = sampleClient || '';
    }
    setActiveProject(draft);
    setRoute('workspace');
  };

  const handleOpenProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    setActiveProject({ ...found });
    setRoute('workspace');
  };

  const handleSaveProject = (projectOverride?: Project) => {
    if (!user) return;
    const target = projectOverride || activeProject;
    if (!target) return;
    const savedList = upsertProject(user.id, target);
    setProjects(savedList);
    const updated = savedList.find((p) => p.id === target.id) || target;
    setActiveProject(updated);
    notify('Project saved to your history!');
  };

  const handleDeleteProject = (projectId: string) => {
    if (!user) return;
    const next = deleteProject(user.id, projectId);
    setProjects(next);
    if (activeProject?.id === projectId) {
      setActiveProject(null);
      setRoute('dashboard');
    }
    notify('Project deleted.');
  };

  if (!user) {
    return (
      <>
        <AuthView onAuthenticated={handleAuthenticated} />
        {toast && (
          <div className="toast">
            <CheckCircle2 size={16} color="#34d399" />
            {toast}
          </div>
        )}
      </>
    );
  }

  const initials = user.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <span className="brand-icon">
              <Sparkles size={18} />
            </span>
            <span>BriefReady AI</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: 12 }}
            onClick={() => handleNewProject()}
          >
            <Plus size={16} /> New Project
          </button>

          <div className="nav-section-label">Workspace</div>
          <button
            className={`nav-item ${route === 'dashboard' ? 'active' : ''}`}
            onClick={() => setRoute('dashboard')}
          >
            <LayoutDashboard size={17} /> Dashboard
          </button>
          <button
            className={`nav-item ${route === 'history' ? 'active' : ''}`}
            onClick={() => setRoute('history')}
          >
            <FolderKanban size={17} /> Project History
            <span
              style={{
                marginLeft: 'auto',
                fontSize: 11,
                background: 'rgba(255,255,255,0.12)',
                padding: '1px 7px',
                borderRadius: 999,
              }}
            >
              {projects.length}
            </span>
          </button>
          <button
            className={`nav-item ${route === 'profile' ? 'active' : ''}`}
            onClick={() => setRoute('profile')}
          >
            <Settings size={17} /> Profile & AI Settings
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initials}</div>
            <div className="user-chip-info">
              <div className="user-chip-name">{user.name}</div>
              <div className="user-chip-email">{user.email}</div>
            </div>
          </div>
          <button className="nav-item" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className="main-area">
        {route === 'dashboard' && (
          <DashboardView
            user={user}
            projects={projects}
            onNewProject={handleNewProject}
            onOpenProject={handleOpenProject}
            onViewHistory={() => setRoute('history')}
          />
        )}

        {route === 'history' && (
          <HistoryView
            projects={projects}
            onOpenProject={handleOpenProject}
            onDeleteProject={handleDeleteProject}
            onNewProject={() => handleNewProject()}
          />
        )}

        {route === 'profile' && (
          <ProfileView
            user={user}
            onUserUpdated={setUser}
            onNotify={notify}
          />
        )}

        {route === 'workspace' && activeProject && (
          <ProjectWorkspace
            user={user}
            project={activeProject}
            onChangeProject={(updater) =>
              setActiveProject((prev) => (prev ? updater(prev) : prev))
            }
            onSaveProject={handleSaveProject}
            onBack={() => setRoute('dashboard')}
            onNotify={notify}
          />
        )}
      </main>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={16} color="#34d399" />
          {toast}
        </div>
      )}
    </div>
  );
}
