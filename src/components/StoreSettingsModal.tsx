import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, RotateCcw, Save, ShieldCheck, Store, X } from 'lucide-react';
import { DEFAULT_STORE_SETTINGS } from '../config/brand';
import { AuthSession, StoreSettings } from '../types/store';
import { changeAdminPassword } from '../utils/auth';

interface StoreSettingsModalProps {
  isOpen: boolean;
  settings: StoreSettings;
  session: AuthSession | null;
  onClose: () => void;
  onSaveSettings: (next: StoreSettings) => void;
}

export const StoreSettingsModal: React.FC<StoreSettingsModalProps> = ({
  isOpen,
  settings,
  session,
  onClose,
  onSaveSettings,
}) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(settings);
      setSavedNotice(false);
      setCurrentPw('');
      setNewPw('');
      setPwMsg(null);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      brandName: form.brandName.trim() || DEFAULT_STORE_SETTINGS.brandName,
      shortName: form.shortName.trim() || DEFAULT_STORE_SETTINGS.shortName,
      tagline: form.tagline.trim() || DEFAULT_STORE_SETTINGS.tagline,
      supportEmail: form.supportEmail.trim() || DEFAULT_STORE_SETTINGS.supportEmail,
      razorpayKeyId: form.razorpayKeyId.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.role !== 'admin') return;
    const res = await changeAdminPassword(session.userId, currentPw, newPw);
    if (!res.ok) {
      setPwMsg({ type: 'err', text: res.error });
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setPwMsg({ type: 'ok', text: 'Admin password updated.' });
  };

  const hasKey = Boolean(form.razorpayKeyId.trim());

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Store and Razorpay Settings"
    >
      <div className="modal-panel modal-panel--settings" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close settings">
          <X size={20} />
        </button>

        <div className="settings-header">
          <span className="section-kicker">Owner Admin • Branding &amp; Payments</span>
          <h2>Store &amp; Razorpay Settings</h2>
          <p>
            Customize storefront branding, connect your Razorpay Key ID for live INR (₹) checkout,
            or update your Owner Admin password.
          </p>
        </div>

        <form className="settings-form" onSubmit={handleSubmit}>
          <div className="settings-section">
            <div className="settings-section-title">
              <Store size={16} />
              <strong>Brand Identity</strong>
            </div>

            <div className="form-grid-2">
              <label className="form-field">
                <span>Store / Studio Name</span>
                <input
                  type="text"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  placeholder="Sohail Rahman Studio"
                />
              </label>

              <label className="form-field">
                <span>Short Monogram</span>
                <input
                  type="text"
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  placeholder="SR"
                />
              </label>
            </div>

            <div className="form-grid-2">
              <label className="form-field">
                <span>Brand Tagline</span>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Support Email</span>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                />
              </label>
            </div>
          </div>

          <div className="settings-section">
            <div className="settings-section-title">
              <KeyRound size={16} />
              <strong>Razorpay Integration (INR ₹)</strong>
              <span className={`pill-badge ${hasKey ? 'is-live' : 'is-demo'}`}>
                {hasKey ? 'Key Configured' : 'Demo Mode'}
              </span>
            </div>

            <label className="form-field">
              <span>Razorpay Key ID (optional: rzp_test_... or rzp_live_...)</span>
              <input
                type="text"
                value={form.razorpayKeyId}
                onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })}
                placeholder="rzp_test_XXXXXXXXXXXXXXXX"
              />
            </label>

            <div className="razorpay-info-box">
              <ShieldCheck size={16} />
              <span>
                When a Razorpay Key ID is entered (or set via <code>VITE_RAZORPAY_KEY_ID</code>),
                checkout loads <code>checkout.razorpay.com/v1/checkout.js</code> in INR. Leave blank
                to use the instant Demo Test Payment fallback.
              </span>
            </div>
          </div>

          <div className="settings-footer">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setForm(DEFAULT_STORE_SETTINGS)}
            >
              <RotateCcw size={15} />
              <span>Reset Defaults</span>
            </button>

            <div className="settings-save-group">
              {savedNotice && <span className="status-pill">Settings Saved</span>}
              <button type="submit" className="btn-primary">
                <Save size={16} />
                <span>Save Settings</span>
              </button>
            </div>
          </div>
        </form>

        {session?.role === 'admin' && (
          <form className="settings-section settings-pw-box" onSubmit={handlePasswordUpdate}>
            <div className="settings-section-title">
              <Lock size={16} />
              <strong>Change Owner Admin Password</strong>
            </div>
            <div className="form-grid-2">
              <label className="form-field">
                <span>Current Password</span>
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  required
                />
              </label>
              <label className="form-field">
                <span>New Password (min 6 chars)</span>
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  minLength={6}
                  required
                />
              </label>
            </div>
            <div className="settings-footer">
              {pwMsg ? (
                <span className={pwMsg.type === 'ok' ? 'status-pill' : 'form-error'}>
                  {pwMsg.text}
                </span>
              ) : (
                <span />
              )}
              <button type="submit" className="btn-secondary btn-sm">
                Update Password
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
