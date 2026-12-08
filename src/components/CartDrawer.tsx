import React, { useState } from 'react';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { BRAND_CONFIG, formatINR, getLicensePrice } from '../config/brand';
import { CATEGORY_META } from '../data/products';
import { CartItem, LicenseTier, Product } from '../types/store';

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  products: Product[];
  appliedPromo: string;
  onApplyPromo: (code: string) => void;
  onClose: () => void;
  onUpdateLicense: (productId: string, license: LicenseTier) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  cart,
  products,
  appliedPromo,
  onApplyPromo,
  onClose,
  onUpdateLicense,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const [promoInput, setPromoInput] = useState(appliedPromo);
  const [promoError, setPromoError] = useState('');

  if (!isOpen) return null;

  const resolvedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        unitPrice: getLicensePrice(product.price, item.license),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce((sum, item) => sum + item.unitPrice, 0);
  const promoRule = appliedPromo ? BRAND_CONFIG.promoCodes[appliedPromo] : undefined;
  const discount = promoRule ? Math.round(subtotal * promoRule.rate) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      onApplyPromo('');
      setPromoError('');
      return;
    }
    if (!BRAND_CONFIG.promoCodes[code]) {
      setPromoError('Invalid code. Try STUDIO20 or SOHAIL15.');
      return;
    }
    setPromoError('');
    onApplyPromo(code);
  };

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-row">
            <ShoppingBag size={20} />
            <h2>Your Cart</h2>
            <span className="pill-count">{resolvedItems.length}</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close cart">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {resolvedItems.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-cart-icon">
                <ShoppingBag size={30} />
              </div>
              <h3>Your cart is empty</h3>
              <p>Explore interactive 3D kits, courses, templates, and shaders to add them here.</p>
              <button type="button" className="btn-primary" onClick={onClose}>
                Browse Products
              </button>
            </div>
          ) : (
            <ul className="cart-list">
              {resolvedItems.map(({ product, license, unitPrice }) => (
                <li key={product.id} className="cart-item">
                  <div
                    className="cart-item-emblem"
                    style={{
                      background: `linear-gradient(135deg, ${product.colors.primary}, ${product.colors.secondary})`,
                    }}
                  >
                    <span>{CATEGORY_META[product.category].shortLabel.slice(0, 2).toUpperCase()}</span>
                  </div>

                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <strong>{product.title}</strong>
                      <button
                        type="button"
                        className="btn-remove"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="cart-item-controls">
                      <select
                        value={license}
                        onChange={(e) => onUpdateLicense(product.id, e.target.value as LicenseTier)}
                        aria-label={`License tier for ${product.title}`}
                        className="license-mini-select"
                      >
                        <option value="personal">Personal License</option>
                        <option value="commercial">Commercial Team</option>
                      </select>

                      <span className="cart-item-price">{formatINR(unitPrice)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolvedItems.length > 0 && (
          <div className="drawer-footer">
            <form className="promo-form" onSubmit={handleApplyPromo}>
              <div className="promo-input-wrap">
                <Tag size={14} />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. STUDIO20)"
                  aria-label="Promo code"
                />
              </div>
              <button type="submit" className="btn-secondary btn-sm">
                Apply
              </button>
            </form>

            {!appliedPromo && (
              <div className="promo-suggestion">
                <span>Try demo code:</span>
                <button
                  type="button"
                  className="promo-chip"
                  onClick={() => {
                    setPromoInput('STUDIO20');
                    setPromoError('');
                    onApplyPromo('STUDIO20');
                  }}
                >
                  STUDIO20 (20% off)
                </button>
              </div>
            )}

            {promoError && <p className="form-error">{promoError}</p>}

            <div className="cart-summary">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && promoRule && (
                <div className="summary-row summary-row--discount">
                  <span>
                    Discount ({appliedPromo} · {promoRule.label})
                  </span>
                  <span>−{formatINR(discount)}</span>
                </div>
              )}
              <div className="summary-row summary-row--total">
                <span>Total (INR)</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary btn-full"
              onClick={onProceedToCheckout}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
