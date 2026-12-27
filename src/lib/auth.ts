import { AIProviderSettings, PasswordResetToken, PublicUser, UserProfile } from '../types';
import { generateId, generateResetCode, generateSalt, hashPassword } from './crypto';

const USERS_KEY = 'briefready_users_v1';
const SESSION_KEY = 'briefready_session_v1';
const RESET_KEY = 'briefready_reset_tokens_v1';

export const DEFAULT_AI_SETTINGS: AIProviderSettings = {
  enabled: false,
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o-mini',
};

function readUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: UserProfile[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toPublicUser(user: UserProfile): PublicUser {
  const { passwordHash: _p, salt: _s, ...pub } = user;
  return {
    ...pub,
    aiSettings: pub.aiSettings ?? { ...DEFAULT_AI_SETTINGS },
  };
}

export function getCurrentUser(): PublicUser | null {
  try {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const users = readUsers();
    const found = users.find((u) => u.id === userId);
    return found ? toPublicUser(found) : null;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function signupUser(params: {
  name: string;
  email: string;
  password: string;
  company?: string;
  role?: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!name) return { error: 'Please enter your full name.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'An account with this email already exists. Please log in.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const now = new Date().toISOString();

  const newUser: UserProfile = {
    id: generateId('usr'),
    name,
    email,
    company: params.company?.trim() || '',
    role: params.role?.trim() || 'Project Manager / Developer',
    passwordHash,
    salt,
    createdAt: now,
    updatedAt: now,
    aiSettings: { ...DEFAULT_AI_SETTINGS },
  };

  users.push(newUser);
  writeUsers(users);
  localStorage.setItem(SESSION_KEY, newUser.id);
  return { user: toPublicUser(newUser) };
}

export async function loginUser(params: {
  email: string;
  password: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!email || !password) {
    return { error: 'Please enter both email and password.' };
  }

  const users = readUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'No account found with this email.' };
  }

  const computed = await hashPassword(password, found.salt);
  if (computed !== found.passwordHash) {
    return { error: 'Incorrect password. Please try again or use Forgot Password.' };
  }

  localStorage.setItem(SESSION_KEY, found.id);
  return { user: toPublicUser(found) };
}

export function requestPasswordReset(emailInput: string): { code?: string; error?: string } {
  const email = emailInput.trim().toLowerCase();
  const users = readUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'No registered account found for that email address.' };
  }

  const code = generateResetCode();
  const token: PasswordResetToken = {
    email,
    code,
    expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
  };

  let tokens: PasswordResetToken[] = [];
  try {
    tokens = JSON.parse(localStorage.getItem(RESET_KEY) || '[]');
  } catch {
    tokens = [];
  }
  tokens = tokens.filter((t) => t.email !== email);
  tokens.push(token);
  localStorage.setItem(RESET_KEY, JSON.stringify(tokens));

  return { code };
}

export async function resetPasswordWithCode(params: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const code = params.code.trim();
  const newPassword = params.newPassword;

  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  let tokens: PasswordResetToken[] = [];
  try {
    tokens = JSON.parse(localStorage.getItem(RESET_KEY) || '[]');
  } catch {
    tokens = [];
  }

  const token = tokens.find((t) => t.email === email && t.code === code);
  if (!token) {
    return { ok: false, error: 'Invalid verification code.' };
  }
  if (Date.now() > token.expiresAt) {
    return { ok: false, error: 'Verification code has expired. Please request a new one.' };
  }

  const users = readUsers();
  const idx = users.findIndex((u) => u.email === email);
  if (idx === -1) return { ok: false, error: 'Account not found.' };

  const salt = generateSalt();
  users[idx].salt = salt;
  users[idx].passwordHash = await hashPassword(newPassword, salt);
  users[idx].updatedAt = new Date().toISOString();
  writeUsers(users);

  localStorage.setItem(
    RESET_KEY,
    JSON.stringify(tokens.filter((t) => t.email !== email))
  );
  return { ok: true };
}

export function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    email?: string;
    company?: string;
    role?: string;
    aiSettings?: AIProviderSettings;
  }
): { user?: PublicUser; error?: string } {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { error: 'User not found.' };

  if (updates.email) {
    const cleanEmail = updates.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (users.some((u, i) => i !== idx && u.email === cleanEmail)) {
      return { error: 'That email is already used by another account.' };
    }
    users[idx].email = cleanEmail;
  }

  if (updates.name !== undefined) {
    const cleanName = updates.name.trim();
    if (!cleanName) return { error: 'Name cannot be empty.' };
    users[idx].name = cleanName;
  }

  if (updates.company !== undefined) users[idx].company = updates.company.trim();
  if (updates.role !== undefined) users[idx].role = updates.role.trim();
  if (updates.aiSettings !== undefined) users[idx].aiSettings = updates.aiSettings;

  users[idx].updatedAt = new Date().toISOString();
  writeUsers(users);
  return { user: toPublicUser(users[idx]) };
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { ok: false, error: 'User not found.' };

  const currentHash = await hashPassword(currentPassword, users[idx].salt);
  if (currentHash !== users[idx].passwordHash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const salt = generateSalt();
  users[idx].salt = salt;
  users[idx].passwordHash = await hashPassword(newPassword, salt);
  users[idx].updatedAt = new Date().toISOString();
  writeUsers(users);
  return { ok: true };
}
