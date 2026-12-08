import React from 'react';
import { Box, Cpu, CreditCard, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { StoreSettings } from '../types/store';
import { useTilt3D } from '../utils/useTilt3D';

interface FeaturesFooterProps {
  settings: StoreSettings;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onOpenSettings: () => void;
}

const STUDIO_PILLARS = [
  {
    icon: Box,
    title: 'Real-Time 3D Inspection',
    desc: 'Every digital asset includes interactive WebGL previews with shading, lighting, and orbit controls before purchase.',
  },
  {
    icon: CreditCard,
    title: 'Razorpay & INR Ready',
    desc: 'Accept UPI, Cards, and NetBanking in ₹ via Razorpay Checkout, or run instant test checkouts out of the box.',
  },
  {
    icon: Cpu,
    title: 'Production-Grade Code & Files',
    desc: 'Clean TypeScript, tokenized Figma systems, optimized GLB/OBJ meshes, and zero-bloat Vite templates.',
  },
  {
    icon: ShieldCheck,
    title: 'Instant License & Delivery',
    desc: 'Automated license keys, downloadable certificates, and persistent library access across sessions.',
  },
];

const FeatureTiltCard: React.FC<{
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  desc: string;
}> = ({ icon: Icon, title, desc }) => {
  const { ref, tiltProps } = useTilt3D<HTMLDivElement>({ maxDeg: 5 });
  return (
    <div ref={ref} className="feature-card tilt-3d-card" {...tiltProps}>
      <div className="feature-icon">
        <Icon size={20} />
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  );
};

export const FeaturesFooter: React.FC<FeaturesFooterProps> = ({
  settings,
  isAdmin,
  onOpenAdmin,
  onOpenSettings,
}) => {
  return (
    <>
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-header-center">
            <span className="section-kicker">Studio Craft</span>
            <h2 className="section-title">Built for Speed, Depth &amp; Ownership</h2>
          </div>

          <div className="features-grid">
            {STUDIO_PILLARS.map((item) => (
              <FeatureTiltCard
                key={item.title}
                icon={item.icon}
                title={item.title}
                desc={item.desc}
              />
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <strong>{settings.brandName}</strong>
            <p>{BRAND_CONFIG.footerTagline}</p>
            <span className="footer-email">{settings.supportEmail}</span>
          </div>

          <div className="footer-links">
            <a href="#showcase">3D Showcase</a>
            <a href="#catalog">Catalog</a>
            {isAdmin ? (
              <>
                <button type="button" onClick={onOpenAdmin}>
                  Manage Products
                </button>
                <button type="button" onClick={onOpenSettings}>
                  Razorpay &amp; Brand Settings
                </button>
              </>
            ) : (
              <button type="button" onClick={onOpenAdmin}>
                Owner Admin Login
              </button>
            )}
          </div>
        </div>

        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} {settings.brandName}. All digital rights reserved.
          </span>
          <span>Promo codes: STUDIO20 (20% off) · SOHAIL15 (15% off)</span>
        </div>
      </footer>
    </>
  );
};
