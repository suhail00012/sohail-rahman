import React, { useEffect, useState } from 'react';
import { KeyRound, RotateCcw, Save, ShieldCheck, Store, X } from 'lucide-react';
import { DEFAULT_STORE_SETTINGS } from '../config/brand';
import { StoreSettings } from '../types/store';

interface StoreSettingsModalProps {
  isOpen: boolean;
  settings: StoreSettings;
  onClose: () => void;
  onSaveSettings: (next: StoreSettings) => void;
}

export const StoreSettingsModal: React.FC<StoreSettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSaveSettings,
}) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(settings);
      setSavedNotice(false);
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
          <span className="section-kicker">Branding &amp; Payments</span>
          <h2>Store &amp; Razorpay Settings</h2>
          <p>
            Customize storefront branding or connect your Razorpay Key ID to switch from Demo Test
            Mode to live INR (₹) checkout immediately.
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
                  placeholder="Mukesh Kumar Studio"
                />
              </label>

              <label className="form-field">
                <span>Short Monogram</span>
                <input
                  type="text"
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  placeholder="MKS"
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
      </div>
    </div>
  );
};
