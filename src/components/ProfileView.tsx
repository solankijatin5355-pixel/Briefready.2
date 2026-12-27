import React, { useState } from 'react';
import { Bot, KeyRound, Save, UserCheck } from 'lucide-react';
import { changeUserPassword, updateUserProfile } from '../lib/auth';
import { AIProviderSettings, PublicUser } from '../types';

interface ProfileViewProps {
  user: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNotify: (msg: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUserUpdated,
  onNotify,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [company, setCompany] = useState(user.company);
  const [role, setRole] = useState(user.role);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const [aiSettings, setAiSettings] = useState<AIProviderSettings>({
    enabled: user.aiSettings?.enabled ?? false,
    provider: user.aiSettings?.provider ?? 'openai',
    apiKey: user.aiSettings?.apiKey ?? '',
    model: user.aiSettings?.model ?? 'gpt-4o-mini',
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr(null);
    const res = updateUserProfile(user.id, { name, email, company, role });
    if (res.error) {
      setProfileErr(res.error);
      return;
    }
    if (res.user) {
      onUserUpdated(res.user);
      onNotify('Profile updated successfully!');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setPwSuccess(null);
    const res = await changeUserPassword(user.id, currentPassword, newPassword);
    if (!res.ok) {
      setPwErr(res.error || 'Failed to update password.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPwSuccess('Password changed successfully.');
    onNotify('Password changed!');
  };

  const handleSaveAI = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateUserProfile(user.id, { aiSettings });
    if (res.user) {
      onUserUpdated(res.user);
      onNotify(
        aiSettings.enabled && aiSettings.apiKey.trim()
          ? 'Real AI integration settings saved!'
          : 'Saved (Rules-Based fallback active).'
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile & AI Settings</h1>
          <p>Manage your account details, security password, and Real AI provider connection.</p>
        </div>
      </div>

      <div className="two-col">
        {/* Profile Management */}
        <div className="card">
          <div className="card-title-row">
            <h3>
              <UserCheck size={18} color="#2563eb" />
              Profile Management
            </h3>
          </div>
          {profileErr && <div className="alert alert-error">{profileErr}</div>}
          <form onSubmit={handleSaveProfile}>
            <div className="field">
              <label>Full Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Email Address</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Company / Organization</label>
              <input
                className="input"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Your studio or company"
              />
            </div>
            <div className="field">
              <label>Role / Title</label>
              <input
                className="input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Founder, PM, Developer"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Save size={15} />
              Save Profile
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card">
          <div className="card-title-row">
            <h3>
              <KeyRound size={18} color="#059669" />
              Change Password
            </h3>
          </div>
          {pwErr && <div className="alert alert-error">{pwErr}</div>}
          {pwSuccess && <div className="alert alert-success">{pwSuccess}</div>}
          <form onSubmit={handleChangePassword}>
            <div className="field">
              <label>Current Password</label>
              <input
                className="input"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>New Password (min 6 characters)</label>
              <input
                className="input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>
            <button type="submit" className="btn btn-secondary">
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Feature 13: Real AI Integration Settings */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title-row">
          <h3>
            <Bot size={18} color="#7c3aed" />
            Real AI Integration (Feature 13)
          </h3>
          <span className={`badge ${aiSettings.enabled && aiSettings.apiKey ? 'badge-approved' : 'badge-neutral'}`}>
            {aiSettings.enabled && aiSettings.apiKey ? 'AI Connected' : 'Rules-Based Fallback Active'}
          </span>
        </div>

        <div className="alert alert-info">
          Connect an OpenAI or Gemini API key for deep context-aware requirement extraction.
          Your API key is stored locally in your browser profile only. If disabled, missing, or
          unreachable, BriefReady AI automatically falls back to the built-in Rules-Based Analysis Engine.
        </div>

        <form onSubmit={handleSaveAI}>
          <div className="inline-row" style={{ marginBottom: 14 }}>
            <input
              id="ai-enabled-toggle"
              type="checkbox"
              checked={aiSettings.enabled}
              onChange={(e) => setAiSettings((prev) => ({ ...prev, enabled: e.target.checked }))}
              style={{ width: 17, height: 17, accentColor: '#2563eb' }}
            />
            <label htmlFor="ai-enabled-toggle" style={{ fontWeight: 600, fontSize: 14 }}>
              Enable Real AI Analysis when analyzing client requests
            </label>
          </div>

          <div className="three-col">
            <div className="field">
              <label>AI Provider</label>
              <select
                className="select"
                value={aiSettings.provider}
                onChange={(e) => {
                  const provider = e.target.value as 'openai' | 'gemini';
                  setAiSettings((prev) => ({
                    ...prev,
                    provider,
                    model: provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini',
                  }));
                }}
              >
                <option value="openai">OpenAI (ChatGPT API)</option>
                <option value="gemini">Google Gemini API</option>
              </select>
            </div>
            <div className="field">
              <label>Model</label>
              <input
                className="input"
                value={aiSettings.model}
                onChange={(e) => setAiSettings((prev) => ({ ...prev, model: e.target.value }))}
                placeholder={aiSettings.provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
              />
            </div>
            <div className="field">
              <label>API Key</label>
              <input
                className="input"
                type="password"
                value={aiSettings.apiKey}
                onChange={(e) => setAiSettings((prev) => ({ ...prev, apiKey: e.target.value }))}
                placeholder={aiSettings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            <Save size={15} />
            Save AI Settings
          </button>
        </form>
      </div>
    </div>
  );
};
