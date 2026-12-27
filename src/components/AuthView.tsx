import React, { useState } from 'react';
import {
  CheckCircle2,
  FileSearch,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  loginUser,
  requestPasswordReset,
  resetPasswordWithCode,
  signupUser,
} from '../lib/auth';
import { PublicUser } from '../types';

interface AuthViewProps {
  onAuthenticated: (user: PublicUser) => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
    setGeneratedCode(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await loginUser({ email, password });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.user) onAuthenticated(res.user);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signupUser({ name, email, password, company });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.user) onAuthenticated(res.user);
  };

  const handleRequestReset = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = requestPasswordReset(email);
    if (res.error) {
      setError(res.error);
      return;
    }
    setGeneratedCode(res.code || null);
    setMessage('A 6-digit password reset code has been generated below (valid for 15 minutes).');
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await resetPasswordWithCode({
      email,
      code: resetCode,
      newPassword,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Could not reset password.');
      return;
    }
    setMessage('Password updated successfully! You can now log in.');
    setGeneratedCode(null);
    setResetCode('');
    setNewPassword('');
    setPassword('');
    setMode('login');
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand-mark">
          <span className="brand-icon">
            <Sparkles size={20} />
          </span>
          <span>BriefReady AI</span>
        </div>

        <div style={{ margin: '40px 0' }}>
          <h1>Turn messy client messages into clear, verified project briefs.</h1>
          <p>
            Analyze client text, PDFs, or DOCX files in seconds. Detect confirmed requirements,
            vague words, missing budgets & deadlines, verify evidence quotes, and export
            client-ready briefs.
          </p>
          <div className="hero-points">
            <div className="hero-point">
              <FileSearch size={18} color="#93c5fd" />
              <span>Instant Requirement, Ambiguity & Missing Info Analysis</span>
            </div>
            <div className="hero-point">
              <ShieldCheck size={18} color="#6ee7b7" />
              <span>Evidence Quote Verification with Human-in-the-Loop Review</span>
            </div>
            <div className="hero-point">
              <CheckCircle2 size={18} color="#fcd34d" />
              <span>PDF/DOCX Upload, Editable Briefs, Checklist & Professional Export</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: '#94a3b8' }}>
          Protected local workspace • Per-user project isolation • AI + Rules-Based fallback
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2>
            {mode === 'login'
              ? 'Welcome back'
              : mode === 'signup'
              ? 'Create your account'
              : 'Reset password'}
          </h2>
          <p className="subtitle">
            {mode === 'login'
              ? 'Sign in to access your BriefReady AI dashboard and projects.'
              : mode === 'signup'
              ? 'Start managing client requirements with full traceability.'
              : 'Verify your account email and choose a new password.'}
          </p>

          {mode !== 'forgot' && (
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin}>
              <div className="field">
                <label>Email Address</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Password</span>
                  <button
                    type="button"
                    className="link-btn"
                    style={{ fontSize: 12.5 }}
                    onClick={() => switchMode('forgot')}
                  >
                    Forgot password?
                  </button>
                </label>
                <input
                  className="input"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Login to Dashboard'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup}>
              <div className="field">
                <label>Full Name</label>
                <input
                  className="input"
                  type="text"
                  placeholder="e.g., Madan Singh Kushwaha"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Company / Studio (optional)</label>
                <input
                  className="input"
                  type="text"
                  placeholder="e.g., PixelCraft Digital"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Email Address</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Password (min 6 characters)</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div>
              {!generatedCode ? (
                <form onSubmit={handleRequestReset}>
                  <div className="field">
                    <label>Registered Email Address</label>
                    <input
                      className="input"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', marginBottom: 12 }}
                  >
                    <KeyRound size={16} />
                    Generate Reset Code
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset}>
                  <div className="alert alert-info">
                    <div>
                      <strong>Local Demo Reset Code:</strong>{' '}
                      <code style={{ fontSize: 16, fontWeight: 800 }}>{generatedCode}</code>
                      <div style={{ fontSize: 12, marginTop: 4 }}>
                        In production, this code is emailed to {email}.
                      </div>
                    </div>
                  </div>
                  <div className="field">
                    <label>Verification Code</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="Enter 6-digit code"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>New Password</label>
                    <input
                      className="input"
                      type="password"
                      placeholder="Min 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', marginBottom: 12 }}
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Reset Password'}
                  </button>
                </form>
              )}

              <button
                type="button"
                className="link-btn"
                onClick={() => switchMode('login')}
              >
                ← Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
