import React, { useMemo, useState } from 'react';
import { ArrowRight, Box, Move3d, Sparkles } from 'lucide-react';
import { BRAND_CONFIG, formatINR } from '../config/brand';
import { CATEGORY_META } from '../data/products';
import { HeroCanvas } from '../three/HeroCanvas';
import { Product, ProductCategory } from '../types/store';
import { useTilt3D } from '../utils/useTilt3D';

interface HeroSectionProps {
  products: Product[];
  onInspectProduct: (product: Product) => void;
  onSelectCategory: (cat: ProductCategory) => void;
}

const SHOWCASE_CATEGORIES: ProductCategory[] = ['ui-kits', 'courses', 'templates', '3d-assets'];

export const HeroSection: React.FC<HeroSectionProps> = ({
  products,
  onInspectProduct,
  onSelectCategory,
}) => {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('ui-kits');
  const { ref: stageRef, tiltProps: stageTilt } = useTilt3D<HTMLDivElement>({ maxDeg: 2.2 });

  const activeProduct = useMemo(() => {
    return (
      products.find((p) => p.category === activeCategory && p.featured) ||
      products.find((p) => p.category === activeCategory) ||
      products[0]
    );
  }, [products, activeCategory]);

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="showcase" className="hero-section">
      <div className="hero-ambient-glow" aria-hidden="true" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-badge">
            <Sparkles size={14} />
            <span>{BRAND_CONFIG.heroBadge}</span>
          </div>

          <h1 className="hero-title">
            {BRAND_CONFIG.heroTitleStart}{' '}
            <span className="gradient-text">{BRAND_CONFIG.heroTitleHighlight}</span>
          </h1>

          <p className="hero-description">{BRAND_CONFIG.heroDescription}</p>

          <div className="hero-cta-row">
            <button type="button" className="btn-primary btn-lg" onClick={scrollToCatalog}>
              <span>Explore Catalog</span>
              <ArrowRight size={18} />
            </button>

            {activeProduct && (
              <button
                type="button"
                className="btn-secondary btn-lg"
                onClick={() => onInspectProduct(activeProduct)}
              >
                <Box size={18} />
                <span>Inspect Featured 3D</span>
              </button>
            )}
          </div>

          <div className="hero-stats">
            {BRAND_CONFIG.stats.map((stat) => (
              <div key={stat.label} className="stat-item">
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div ref={stageRef} className="hero-stage-card tilt-3d-card" {...stageTilt}>
          <div className="hero-stage-topbar">
            <div className="stage-hint">
              <Move3d size={14} />
              <span>Drag to Orbit 3D Stage</span>
            </div>
            <div className="stage-pills" role="tablist" aria-label="3D Hero Showcase Category">
              {SHOWCASE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  className={`stage-pill ${activeCategory === cat ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {CATEGORY_META[cat].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="hero-canvas-wrap">
            {activeProduct && (
              <HeroCanvas modelType={activeProduct.modelType} colors={activeProduct.colors} />
            )}
          </div>

          {activeProduct && (
            <div className="hero-stage-hud">
              <div className="hud-info">
                <span className="hud-cat">{CATEGORY_META[activeProduct.category].label}</span>
                <strong className="hud-title">{activeProduct.title}</strong>
              </div>
              <div className="hud-actions">
                <span className="hud-price">{formatINR(activeProduct.price)}</span>
                <button
                  type="button"
                  className="btn-hud"
                  onClick={() => {
                    onSelectCategory(activeProduct.category);
                    onInspectProduct(activeProduct);
                  }}
                >
                  Inspect
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
