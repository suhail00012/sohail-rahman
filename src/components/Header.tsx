import React from 'react';
import {
  Download,
  Lock,
  Moon,
  PlusSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import { formatINR } from '../config/brand';
import { AuthSession, StoreSettings } from '../types/store';

interface HeaderProps {
  settings: StoreSettings;
  session: AuthSession | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  cartCount: number;
  cartTotal: number;
  orderCount: number;
  onOpenCart: () => void;
  onOpenDownloads: () => void;
  onOpenAdmin: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  session,
  theme,
  onToggleTheme,
  cartCount,
  cartTotal,
  orderCount,
  onOpenCart,
  onOpenDownloads,
  onOpenAdmin,
  onOpenSettings,
  onOpenAuth,
}) => {
  const hasRazorpayKey = Boolean(settings.razorpayKeyId.trim());
  const isAdmin = session?.role === 'admin';
  const shortUserName = session?.name.split(' ')[0] || 'Account';

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a href="#top" className="brand-lockup" aria-label={settings.brandName}>
          <div className="brand-cube" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
              <defs>
                <linearGradient id="brandGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <rect width="36" height="36" rx="10" fill="url(#brandGrad)" fillOpacity="0.16" />
              <path
                d="M18 6L29 12.2V23.8L18 30L7 23.8V12.2L18 6Z"
                stroke="url(#brandGrad)"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M18 6V18M18 18L29 12.2M18 18L7 12.2"
                stroke="url(#brandGrad)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">{settings.brandName}</span>
            <span className="brand-sub">{settings.tagline}</span>
          </div>
        </a>

        <nav className="header-nav" aria-label="Primary">
          <a href="#showcase">Showcase</a>
          <a href="#catalog">Catalog</a>
          <a href="#features">Studio Craft</a>
        </nav>

        <div className="header-actions">
          {isAdmin ? (
            <>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={onOpenAdmin}
                title="Add or manage store products"
              >
                <PlusSquare size={16} />
                <span className="hide-mobile">Manage Products</span>
              </button>

              <button
                type="button"
                className="btn-icon"
                onClick={onOpenSettings}
                title={
                  hasRazorpayKey
                    ? 'Store & Razorpay Settings (Key Connected)'
                    : 'Store & Razorpay Settings (Demo Mode)'
                }
                aria-label="Store and Razorpay Settings"
              >
                <Settings size={17} />
                <span
                  className={`status-dot ${hasRazorpayKey ? 'status-dot--live' : 'status-dot--demo'}`}
                  aria-hidden="true"
                />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={onOpenAdmin}
              title="Owner Admin Login required to manage products & Razorpay settings"
            >
              <Lock size={14} />
              <span className="hide-mobile">Admin</span>
            </button>
          )}

          {orderCount > 0 && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={onOpenDownloads}
              title="Purchased downloads & license keys"
            >
              <Download size={16} />
              <span className="hide-mobile">Downloads</span>
              <span className="pill-count">{orderCount}</span>
            </button>
          )}

          <button
            type="button"
            className={`btn-account ${session ? 'is-signed-in' : ''}`}
            onClick={onOpenAuth}
            title={session ? `Signed in as ${session.email}` : 'User or Admin Login'}
          >
            {isAdmin ? <ShieldCheck size={15} /> : <User size={15} />}
            <span className="hide-mobile">{session ? shortUserName : 'Login'}</span>
            {session && (
              <span className={`role-badge role-badge--${session.role}`}>
                {session.role === 'admin' ? 'Admin' : 'User'}
              </span>
            )}
          </button>

          <button
            type="button"
            className="btn-icon"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Studio Light' : 'Switch to Obsidian Dark'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            className="btn-cart"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
          >
            <ShoppingBag size={17} />
            <span>Cart</span>
            {cartCount > 0 ? (
              <span className="cart-badge">
                {cartCount} · {formatINR(cartTotal)}
              </span>
            ) : (
              <span className="cart-badge cart-badge--empty">0</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
