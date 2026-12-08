import React, { useEffect, useState } from 'react';
import {
  Download,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  PlusSquare,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthSession } from '../types/store';
import {
  hasAdminAccount,
  loginAccount,
  registerUserAccount,
  setupAdminAccount,
} from '../utils/auth';

export type AuthTab = 'user-login' | 'user-signup' | 'admin';

interface AuthModalProps {
  isOpen: boolean;
  initialTab: AuthTab;
  contextHint?: string;
  session: AuthSession | null;
  onClose: () => void;
  onAuthSuccess: (session: AuthSession, tabUsed: AuthTab) => void;
  onLogout: () => void;
  onOpenDownloads: () => void;
  onOpenAdminProducts: () => void;
  onOpenStoreSettings: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialTab,
  contextHint,
  session,
  onClose,
  onAuthSuccess,
  onLogout,
  onOpenDownloads,
  onOpenAdminProducts,
  onOpenStoreSettings,
}) => {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const adminExists = isOpen ? hasAdminAccount() : true;

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setError('');
      setBusy(false);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (tab === 'user-signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setBusy(true);
      const res = await registerUserAccount(name, email, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.session, tab);
      return;
    }

    if (tab === 'admin' && !adminExists) {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setBusy(true);
      const res = await setupAdminAccount(name, email, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.session, tab);
      return;
    }

    setBusy(true);
    const res = await loginAccount(email, password, tab === 'admin' ? 'admin' : 'user');
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthSuccess(res.session, tab);
  };

  const showAccountOverview = Boolean(session && !(tab === 'admin' && session.role !== 'admin'));

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Account Authentication"
    >
      <div className="modal-panel modal-panel--auth" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close auth modal">
          <X size={20} />
        </button>

        {showAccountOverview && session ? (
          <div className="auth-overview">
            <div className="auth-profile-head">
              <div className={`auth-avatar ${session.role === 'admin' ? 'is-admin' : ''}`}>
                {session.role === 'admin' ? <ShieldCheck size={24} /> : <User size={24} />}
              </div>
              <div>
                <div className="auth-role-row">
                  <span className={`role-badge role-badge--${session.role}`}>
                    {session.role === 'admin' ? 'OWNER ADMIN' : 'CUSTOMER'}
                  </span>
                </div>
                <h2>{session.name}</h2>
                <p className="muted">{session.email}</p>
              </div>
            </div>

            <div className="auth-quick-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  onClose();
                  onOpenDownloads();
                }}
              >
                <Download size={16} />
                <span>My Purchases &amp; Downloads</span>
              </button>

              {session.role === 'admin' ? (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onClose();
                      onOpenAdminProducts();
                    }}
                  >
                    <PlusSquare size={16} />
                    <span>Manage Store Products</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      onClose();
                      onOpenStoreSettings();
                    }}
                  >
                    <Settings size={16} />
                    <span>Store Settings &amp; Razorpay</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => switchTab('admin')}
                >
                  <Lock size={16} />
                  <span>{adminExists ? 'Switch to Admin Login' : 'Set Up Owner Admin'}</span>
                </button>
              )}
            </div>

            <div className="auth-overview-footer">
              <button type="button" className="btn-ghost btn-sm" onClick={onLogout}>
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="auth-flow">
            <div className="settings-header">
              <span className="section-kicker">Store Account &amp; Access</span>
              <h2>
                {tab === 'admin'
                  ? adminExists
                    ? 'Owner Admin Sign In'
                    : 'Create Owner Admin Account'
                  : tab === 'user-signup'
                    ? 'Create Customer Account'
                    : 'Welcome Back'}
              </h2>
              <p>
                {contextHint ||
                  (tab === 'admin' && !adminExists
                    ? 'First-time setup: create your protected owner account to manage products and Razorpay settings.'
                    : tab === 'admin'
                      ? 'Sign in with your Owner Admin credentials to manage products and payment keys.'
                      : 'Sign in to auto-fill checkout and keep your purchases & license keys organized.')}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Authentication Mode">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'user-login'}
                className={`auth-tab ${tab === 'user-login' ? 'is-active' : ''}`}
                onClick={() => switchTab('user-login')}
              >
                <LogIn size={14} />
                <span>User Login</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'user-signup'}
                className={`auth-tab ${tab === 'user-signup' ? 'is-active' : ''}`}
                onClick={() => switchTab('user-signup')}
              >
                <UserPlus size={14} />
                <span>Sign Up</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'admin'}
                className={`auth-tab ${tab === 'admin' ? 'is-active' : ''}`}
                onClick={() => switchTab('admin')}
              >
                <KeyRound size={14} />
                <span>{adminExists ? 'Admin Login' : 'Admin Setup'}</span>
              </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {(tab === 'user-signup' || (tab === 'admin' && !adminExists)) && (
                <label className="form-field">
                  <span>{tab === 'admin' ? 'Owner Name' : 'Full Name'}</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tab === 'admin' ? 'e.g. Sohail Rahman' : 'Your full name'}
                    required
                  />
                </label>
              )}

              <label className="form-field">
                <span>Email Address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tab === 'admin' ? 'owner@studio.com' : 'you@domain.com'}
                  required
                />
              </label>

              <label className="form-field">
                <span>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
              </label>

              {(tab === 'user-signup' || (tab === 'admin' && !adminExists)) && (
                <label className="form-field">
                  <span>Confirm Password</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    minLength={6}
                    required
                  />
                </label>
              )}

              {tab === 'admin' && !adminExists && (
                <div className="razorpay-info-box">
                  <ShieldCheck size={16} />
                  <span>
                    Passwords are salted per account and hashed with SHA-256 locally in your browser
                    (never stored in plain text).
                  </span>
                </div>
              )}

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="btn-primary btn-full" disabled={busy}>
                {busy
                  ? 'Verifying...'
                  : tab === 'admin'
                    ? adminExists
                      ? 'Unlock Admin Dashboard'
                      : 'Create Owner Admin & Continue'
                    : tab === 'user-signup'
                      ? 'Create Account'
                      : 'Sign In'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
