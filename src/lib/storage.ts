import { Project } from '../types';
import { generateId } from './crypto';

function keyForUser(userId: string): string {
  return `briefready_projects_v1_${userId}`;
}

export function loadUserProjects(userId: string): Project[] {
  try {
    const raw = localStorage.getItem(keyForUser(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && p.userId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch {
    return [];
  }
}

export function saveUserProjects(userId: string, projects: Project[]): void {
  localStorage.setItem(keyForUser(userId), JSON.stringify(projects));
}

export function upsertProject(userId: string, project: Project): Project[] {
  const projects = loadUserProjects(userId);
  const now = new Date().toISOString();
  const safeProject: Project = {
    ...project,
    userId,
    updatedAt: now,
    createdAt: project.createdAt || now,
  };
  const idx = projects.findIndex((p) => p.id === safeProject.id);
  if (idx >= 0) {
    projects[idx] = safeProject;
  } else {
    projects.unshift(safeProject);
  }
  saveUserProjects(userId, projects);
  return projects.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function deleteProject(userId: string, projectId: string): Project[] {
  const next = loadUserProjects(userId).filter((p) => p.id !== projectId);
  saveUserProjects(userId, next);
  return next;
}

export function createEmptyProject(userId: string): Project {
  const now = new Date().toISOString();
  return {
    id: generateId('prj'),
    userId,
    title: 'Untitled Project',
    clientName: '',
    originalRequest: '',
    projectType: 'Website',
    requirements: [],
    missingChecks: [],
    questions: [],
    checklist: [],
    brief: {
      title: 'Untitled Project',
      overview: '',
      projectType: 'Website',
      budget: 'To Be Confirmed',
      deadline: 'To Be Confirmed',
      scope: 'To Be Confirmed',
      contentOwner: 'To Be Confirmed',
      acceptanceCriteria: 'To Be Confirmed',
      status: 'Draft',
      reviewedBeforeApproval: false,
      lastEditedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  };
}
