import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Download,
  FileEdit,
  FileText,
  HelpCircle,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { analyzeClientRequest } from '../lib/aiClient';
import { Project, PublicUser } from '../types';
import { BriefTab } from './workspace/BriefTab';
import { ChecklistTab } from './workspace/ChecklistTab';
import { ExportTab } from './workspace/ExportTab';
import { InputTab } from './workspace/InputTab';
import { QuestionsTab } from './workspace/QuestionsTab';
import { RequirementsTab } from './workspace/RequirementsTab';

interface ProjectWorkspaceProps {
  user: PublicUser;
  project: Project;
  onChangeProject: (updater: (prev: Project) => Project) => void;
  onSaveProject: (projectOverride?: Project) => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

type WorkspaceTab = 'input' | 'requirements' | 'questions' | 'brief' | 'checklist' | 'export';

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  user,
  project,
  onChangeProject,
  onSaveProject,
  onBack,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    project.analysisMeta ? 'requirements' : 'input'
  );
  const [analyzing, setAnalyzing] = useState(false);

  const confirmedCount = project.requirements.filter((r) => r.category === 'confirmed').length;
  const unclearCount = project.requirements.filter((r) => r.category === 'unclear').length;
  const missingCount = project.missingChecks.filter((m) => m.isMissing).length;

  const handleAnalyze = async () => {
    const text = project.originalRequest.trim();
    if (!text) return;
    setAnalyzing(true);
    try {
      const result = await analyzeClientRequest(
        text,
        user.aiSettings,
        project.analysisMeta?.runCount ?? 0
      );

      const updated: Project = {
        ...project,
        title:
          project.title === 'Untitled Project' || !project.title.trim()
            ? result.suggestedTitle
            : project.title,
        projectType: result.projectType,
        requirements: result.requirements,
        missingChecks: result.missingChecks,
        questions: result.questions,
        checklist: result.checklist,
        brief: {
          ...result.brief,
          title:
            project.title === 'Untitled Project' || !project.title.trim()
              ? result.suggestedTitle
              : project.title,
        },
        analysisMeta: result.analysisMeta,
        updatedAt: new Date().toISOString(),
      };

      onChangeProject(() => updated);
      onSaveProject(updated);
      setActiveTab('requirements');
      onNotify(
        result.analysisMeta.fallbackUsed
          ? 'Analyzed with Rules-Based Fallback (AI unavailable).'
          : result.analysisMeta.engine === 'ai'
          ? 'Analysis complete using Real AI! Evidence quotes cross-checked.'
          : 'Requirement analysis complete!'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div>
      {/* Workspace Header */}
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <button
            className="link-btn"
            style={{ marginBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={onBack}
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
          <h1>{project.brief.title || project.title || 'Untitled Project'}</h1>
          <div className="inline-row" style={{ marginTop: 4 }}>
            <span className="badge badge-blue">{project.brief.projectType}</span>
            <span
              className={`badge ${
                project.brief.status === 'Approved' || project.brief.status === 'Final'
                  ? 'badge-approved'
                  : 'badge-neutral'
              }`}
            >
              Status: {project.brief.status}
            </span>
            {project.analysisMeta && (
              <span className="muted">
                Last analyzed via{' '}
                <strong>
                  {project.analysisMeta.engine === 'ai'
                    ? `${project.analysisMeta.provider?.toUpperCase()} AI`
                    : 'Rules-Based Engine'}
                </strong>{' '}
                (Run #{project.analysisMeta.runCount})
              </span>
            )}
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => onSaveProject()}>
            <Save size={15} />
            Save Project
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs-bar">
        <button
          className={`tab-btn ${activeTab === 'input' ? 'active' : ''}`}
          onClick={() => setActiveTab('input')}
        >
          <FileText size={16} /> Input & Upload
        </button>
        <button
          className={`tab-btn ${activeTab === 'requirements' ? 'active' : ''}`}
          onClick={() => setActiveTab('requirements')}
        >
          <ShieldCheck size={16} /> Requirements & Evidence
          <span className="tab-count">{confirmedCount + unclearCount + missingCount}</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'questions' ? 'active' : ''}`}
          onClick={() => setActiveTab('questions')}
        >
          <HelpCircle size={16} /> Questions
          <span className="tab-count">{project.questions.length}</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'brief' ? 'active' : ''}`}
          onClick={() => setActiveTab('brief')}
        >
          <FileEdit size={16} /> Project Brief
        </button>
        <button
          className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}
          onClick={() => setActiveTab('checklist')}
        >
          <CheckSquare size={16} /> Checklist
          <span className="tab-count">{project.checklist.length}</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
        >
          <Download size={16} /> Copy & Export
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'input' && (
        <InputTab
          project={project}
          aiSettings={user.aiSettings}
          analyzing={analyzing}
          onUpdateProject={onChangeProject}
          onAnalyze={handleAnalyze}
          onNotify={onNotify}
        />
      )}
      {activeTab === 'requirements' && (
        <RequirementsTab
          project={project}
          onUpdateProject={onChangeProject}
          onNotify={onNotify}
        />
      )}
      {activeTab === 'questions' && (
        <QuestionsTab
          project={project}
          onUpdateProject={onChangeProject}
          onNotify={onNotify}
        />
      )}
      {activeTab === 'brief' && (
        <BriefTab
          project={project}
          onUpdateProject={onChangeProject}
          onSaveProject={() => onSaveProject()}
          onNotify={onNotify}
        />
      )}
      {activeTab === 'checklist' && (
        <ChecklistTab
          project={project}
          onUpdateProject={onChangeProject}
          onSaveProject={() => onSaveProject()}
          onNotify={onNotify}
        />
      )}
      {activeTab === 'export' && <ExportTab project={project} onNotify={onNotify} />}
    </div>
  );
};
