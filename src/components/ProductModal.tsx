import React, { useEffect, useState } from 'react';
import {
  Check,
  Layers,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { formatINR, getLicensePrice } from '../config/brand';
import { CATEGORY_META } from '../data/products';
import { ModalInspectorCanvas } from '../three/ModalInspectorCanvas';
import {
  LicenseTier,
  LightingPreset,
  Product,
  ShadingMode,
} from '../types/store';

interface ProductModalProps {
  product: Product | null;
  inCart: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, license: LicenseTier) => void;
  onBuyNow: (product: Product, license: LicenseTier) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  inCart,
  onClose,
  onAddToCart,
  onBuyNow,
}) => {
  const [license, setLicense] = useState<LicenseTier>('personal');
  const [shadingMode, setShadingMode] = useState<ShadingMode>('studio');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('studio');
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    if (!product) return;
    setLicense('personal');
    setShadingMode('studio');
    setLightingPreset('studio');
    setAutoRotate(true);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const personalPrice = getLicensePrice(product.price, 'personal');
  const commercialPrice = getLicensePrice(product.price, 'commercial');
  const activePrice = license === 'commercial' ? commercialPrice : personalPrice;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.title}>
      <div className="modal-panel modal-panel--product" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close product modal">
          <X size={20} />
        </button>

        <div className="product-modal-grid">
          {/* Left: Interactive 3D Studio Inspector */}
          <div className="inspector-pane">
            <div
              className="inspector-viewport"
              style={{
                background: `radial-gradient(circle at 50% 45%, ${product.colors.primary}26, rgba(11, 14, 24, 0.92) 78%)`,
              }}
            >
              <div className="inspector-badge-row">
                <span className="inspector-tag">Interactive 3D Inspector</span>
                <span className="inspector-hint">Drag to Orbit • Scroll to Zoom</span>
              </div>

              <ModalInspectorCanvas
                modelType={product.modelType}
                colors={product.colors}
                shadingMode={shadingMode}
                lightingPreset={lightingPreset}
                autoRotate={autoRotate}
                resetSignal={resetSignal}
              />
            </div>

            <div className="inspector-toolbar">
              <div className="inspector-control-group">
                <span className="control-label">
                  <Layers size={13} /> Shading
                </span>
                <div className="segmented-pills">
                  {(['studio', 'wireframe', 'clay'] as ShadingMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={shadingMode === mode ? 'is-active' : ''}
                      onClick={() => setShadingMode(mode)}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inspector-control-group">
                <span className="control-label">
                  <Sun size={13} /> Lighting
                </span>
                <div className="segmented-pills">
                  {(['studio', 'cyber', 'sunset'] as LightingPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={lightingPreset === preset ? 'is-active' : ''}
                      onClick={() => setLightingPreset(preset)}
                    >
                      {preset.charAt(0).toUpperCase() + preset.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inspector-utility-btns">
                <button
                  type="button"
                  className={`btn-chip ${autoRotate ? 'is-active' : ''}`}
                  onClick={() => setAutoRotate((v) => !v)}
                >
                  <Sparkles size={13} />
                  <span>Auto-Spin</span>
                </button>
                <button
                  type="button"
                  className="btn-chip"
                  onClick={() => setResetSignal((n) => n + 1)}
                >
                  <RotateCcw size={13} />
                  <span>Reset View</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Product Info & License Selection */}
          <div className="product-detail-pane">
            <div className="detail-meta">
              <span className="detail-category">{CATEGORY_META[product.category].label}</span>
              <span className="detail-version">{product.version}</span>
              <span className="detail-size">{product.fileSize}</span>
              <span className="card-rating">
                <Star size={14} fill="currentColor" />
                <span>{product.rating.toFixed(2)}</span>
                <span className="muted">({product.reviewCount})</span>
              </span>
            </div>

            <h2 className="detail-title">{product.title}</h2>
            <p className="detail-description">{product.description}</p>

            <div className="detail-formats">
              {product.formats.map((fmt) => (
                <span key={fmt} className="format-pill format-pill--lg">
                  {fmt}
                </span>
              ))}
            </div>

            <div className="license-selector">
              <span className="section-label">Choose License Tier</span>
              <div className="license-cards">
                <button
                  type="button"
                  className={`license-card ${license === 'personal' ? 'is-selected' : ''}`}
                  onClick={() => setLicense('personal')}
                >
                  <div className="license-card-top">
                    <strong>Personal</strong>
                    <span>{formatINR(personalPrice)}</span>
                  </div>
                  <p>1 creator, personal & portfolio projects</p>
                </button>

                <button
                  type="button"
                  className={`license-card ${license === 'commercial' ? 'is-selected' : ''}`}
                  onClick={() => setLicense('commercial')}
                >
                  <div className="license-card-top">
                    <strong>Commercial Team</strong>
                    <span>{formatINR(commercialPrice)}</span>
                  </div>
                  <p>Up to 10 seats, unlimited client & SaaS apps</p>
                </button>
              </div>
            </div>

            <div className="detail-highlights">
              <span className="section-label">What&apos;s Included</span>
              <ul>
                {product.highlights.map((item) => (
                  <li key={item}>
                    <Check size={15} className="check-icon" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="detail-cta-bar">
              <div className="detail-price-box">
                <span className="detail-price">{formatINR(activePrice)}</span>
                <span className="detail-tax">Instant download & license key</span>
              </div>

              <div className="detail-btn-group">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onAddToCart(product, license)}
                >
                  <ShoppingBag size={17} />
                  <span>{inCart ? 'Update Cart' : 'Add to Cart'}</span>
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onBuyNow(product, license)}
                >
                  <Zap size={17} />
                  <span>Buy Now</span>
                </button>
              </div>
            </div>

            <div className="detail-guarantee">
              <ShieldCheck size={15} />
              <span>Secure Razorpay / UPI checkout • Lifetime asset updates</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
