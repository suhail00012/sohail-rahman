import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye, Move3d, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../config/brand';
import { CATEGORY_META } from '../data/products';
import { sharedPreviewRenderer } from '../three/sharedPreviewRenderer';
import { Product } from '../types/store';
import { useTilt3D } from '../utils/useTilt3D';
import { Css3DFallback } from './Css3DFallback';

interface ProductCardProps {
  product: Product;
  inCart: boolean;
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  inCart,
  onInspect,
  onAddToCart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const { ref: cardRef, tiltProps } = useTilt3D<HTMLElement>({ maxDeg: 5.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ok = sharedPreviewRenderer.register(
      product.id,
      canvas,
      product.modelType,
      product.colors
    );
    if (!ok) {
      setWebglUnavailable(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          sharedPreviewRenderer.setVisible(product.id, entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      sharedPreviewRenderer.unregister(product.id);
    };
  }, [product.id, product.modelType, product.colors]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = { active: true, x: e.clientX, y: e.clientY };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.x;
    const dy = e.clientY - draggingRef.current.y;
    draggingRef.current.x = e.clientX;
    draggingRef.current.y = e.clientY;
    sharedPreviewRenderer.addDragDelta(product.id, dx, dy);
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
    setIsDragging(false);
  };

  return (
    <article
      ref={cardRef}
      className="product-card tilt-3d-card"
      onPointerMove={tiltProps.onPointerMove}
      onTouchMove={tiltProps.onTouchMove}
      onTouchEnd={tiltProps.onTouchEnd}
      onMouseEnter={() => sharedPreviewRenderer.setHovered(product.id, true)}
      onMouseLeave={() => {
        tiltProps.onPointerLeave();
        sharedPreviewRenderer.setHovered(product.id, false);
        draggingRef.current.active = false;
        setIsDragging(false);
      }}
    >
      <div
        className="card-3d-stage"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${product.colors.primary}2b, rgba(7, 10, 20, 0.35) 75%)`,
        }}
      >
        {product.badge && <span className="card-badge">{product.badge}</span>}

        <span className="card-drag-hint">
          <Move3d size={12} />
          <span>Drag 3D</span>
        </span>

        {webglUnavailable ? (
          <Css3DFallback
            compact
            primary={product.colors.primary}
            secondary={product.colors.secondary}
            label={`3D preview for ${product.title}`}
          />
        ) : (
          <canvas
            ref={canvasRef}
            className={`card-canvas ${isDragging ? 'is-dragging' : ''}`}
            aria-label={`Interactive 3D preview for ${product.title}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        )}

        <button
          type="button"
          className="card-quick-inspect"
          onClick={() => onInspect(product)}
          title="Open 3D Studio Inspector"
        >
          <Eye size={14} />
          <span>Inspect 3D</span>
        </button>
      </div>

      <div className="card-body">
        <div className="card-meta-row">
          <span className="card-category">{CATEGORY_META[product.category].shortLabel}</span>
          <span className="card-rating" title={`${product.reviewCount} reviews`}>
            <Star size={13} fill="currentColor" />
            <span>{product.rating.toFixed(2)}</span>
            <span className="muted">({product.reviewCount})</span>
          </span>
        </div>

        <h3 className="card-title">
          <button type="button" className="card-title-btn" onClick={() => onInspect(product)}>
            {product.title}
          </button>
        </h3>

        <p className="card-tagline">{product.tagline}</p>

        <div className="card-formats">
          {product.formats.slice(0, 3).map((fmt) => (
            <span key={fmt} className="format-pill">
              {fmt}
            </span>
          ))}
          {product.formats.length > 3 && (
            <span className="format-pill">+{product.formats.length - 3}</span>
          )}
        </div>

        <div className="card-footer">
          <div className="card-price-group">
            <span className="card-price">{formatINR(product.price)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="card-price-old">{formatINR(product.originalPrice)}</span>
            )}
          </div>

          <button
            type="button"
            className={`btn-card-add ${inCart ? 'is-in-cart' : ''}`}
            onClick={() => onAddToCart(product)}
          >
            {inCart ? (
              <>
                <Check size={15} />
                <span>In Cart</span>
              </>
            ) : (
              <>
                <ShoppingBag size={15} />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
