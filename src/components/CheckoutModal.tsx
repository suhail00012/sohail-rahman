import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileText,
  Lock,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { BRAND_CONFIG, formatINR, getLicensePrice } from '../config/brand';
import { CartItem, Order, Product, PurchasedItem, StoreSettings } from '../types/store';
import {
  downloadOrderReceiptJson,
  downloadProduct3DMesh,
  downloadProductManifest,
} from '../utils/exportDownload';
import { openRazorpayCheckout } from '../utils/razorpay';

interface CheckoutModalProps {
  isOpen: boolean;
  cart: CartItem[];
  products: Product[];
  appliedPromo: string;
  settings: StoreSettings;
  onClose: () => void;
  onOpenSettings: () => void;
  onCompleteOrder: (order: Order) => void;
}

function generateLicenseKey(slug: string): string {
  const prefix = slug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || 'ITEM';
  const rand = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `MKS-${prefix}-${rand()}-${rand()}`;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  cart,
  products,
  appliedPromo,
  settings,
  onClose,
  onOpenSettings,
  onCompleteOrder,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setCompletedOrder(null);
      setFormError('');
      setProcessing(false);
      setCopiedKey('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const resolvedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        product,
        license: item.license,
        unitPrice: getLicensePrice(product.price, item.license),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce((sum, item) => sum + item.unitPrice, 0);
  const promoRule = appliedPromo ? BRAND_CONFIG.promoCodes[appliedPromo] : undefined;
  const discountAmount = promoRule ? Math.round(subtotal * promoRule.rate) : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount);

  const razorpayKey = settings.razorpayKeyId.trim();
  const hasRazorpayKey = Boolean(razorpayKey);

  const finalizeOrder = (paymentMethod: 'razorpay' | 'demo', razorpayPaymentId?: string) => {
    const purchasedItems: PurchasedItem[] = resolvedItems.map((item) => ({
      product: item.product,
      license: item.license,
      unitPrice: item.unitPrice,
      licenseKey: generateLicenseKey(item.product.slug),
    }));

    const order: Order = {
      orderId: `MKS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      customerName: name.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim() || undefined,
      paymentMethod,
      razorpayPaymentId,
      promoCode: appliedPromo || undefined,
      discountAmount,
      totalAmount,
      items: purchasedItems,
    };

    setCompletedOrder(order);
    setProcessing(false);
    onCompleteOrder(order);
  };

  const validateBilling = (): boolean => {
    if (!name.trim()) {
      setFormError('Please enter your full name for the license certificate.');
      return false;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return false;
    }
    if (resolvedItems.length === 0) {
      setFormError('Your cart is empty.');
      return false;
    }
    setFormError('');
    return true;
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBilling()) return;

    if (!hasRazorpayKey || totalAmount === 0) {
      setProcessing(true);
      setTimeout(() => finalizeOrder('demo'), 350);
      return;
    }

    setProcessing(true);
    const result = await openRazorpayCheckout({
      key: razorpayKey,
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      name: settings.brandName,
      description:
        resolvedItems.length === 1
          ? resolvedItems[0].product.title
          : `${resolvedItems.length} Digital Products`,
      prefill: {
        name: name.trim(),
        email: email.trim(),
        contact: phone.trim() || undefined,
      },
      notes: {
        store: settings.brandName,
        items: resolvedItems.map((i) => `${i.product.id}:${i.license}`).join(','),
      },
      theme: {
        color: '#6366f1',
      },
      handler: (response) => {
        finalizeOrder('razorpay', response.razorpay_payment_id);
      },
      modal: {
        ondismiss: () => {
          setProcessing(false);
        },
      },
    });

    if (!result.launched) {
      setProcessing(false);
      setFormError(result.error || 'Razorpay could not be opened. Try Demo Test Payment below.');
    }
  };

  const handleCopyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setCopiedKey(key);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="modal-panel modal-panel--checkout" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close checkout">
          <X size={20} />
        </button>

        {!completedOrder ? (
          <div className="checkout-layout">
            <div className="checkout-header">
              <span className="section-kicker">Instant Digital Delivery</span>
              <h2>Checkout &amp; License Activation</h2>
            </div>

            <div className={`payment-mode-banner ${hasRazorpayKey ? 'is-live' : 'is-demo'}`}>
              <div className="banner-info">
                {hasRazorpayKey ? <ShieldCheck size={18} /> : <AlertCircle size={18} />}
                <div>
                  <strong>
                    {hasRazorpayKey
                      ? 'Razorpay Checkout Connected'
                      : 'Demo Test Payment Mode (No Razorpay Key Set)'}
                  </strong>
                  <p>
                    {hasRazorpayKey
                      ? `Using Key ID ${razorpayKey.slice(0, 10)}••• • UPI, Cards & NetBanking in INR`
                      : 'Add your Razorpay Key ID in Store Settings anytime to accept live INR payments.'}
                  </p>
                </div>
              </div>
              <button type="button" className="btn-chip" onClick={onOpenSettings}>
                <Settings size={13} />
                <span>{hasRazorpayKey ? 'Edit Key' : 'Connect Razorpay'}</span>
              </button>
            </div>

            <form className="checkout-form" onSubmit={handleCheckoutSubmit}>
              <div className="checkout-columns">
                <div className="checkout-fields">
                  <div className="field-header-row">
                    <span className="section-label">Billing &amp; License Details</span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setName('Aarav Sharma');
                        setEmail('aarav@studio.in');
                        setPhone('9876543210');
                        setFormError('');
                      }}
                    >
                      Fill demo buyer
                    </button>
                  </div>

                  <label className="form-field">
                    <span>Full Name (for license certificate)</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Mukesh Kumar"
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Email Address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Phone (Optional, pre-fills Razorpay UPI)</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                    />
                  </label>

                  {formError && <p className="form-error">{formError}</p>}
                </div>

                <div className="checkout-order-box">
                  <span className="section-label">Order Summary ({resolvedItems.length})</span>
                  <ul className="checkout-items">
                    {resolvedItems.map((item) => (
                      <li key={item.product.id}>
                        <div>
                          <strong>{item.product.title}</strong>
                          <span>
                            {item.license === 'commercial' ? 'Commercial Team' : 'Personal'} License
                          </span>
                        </div>
                        <span>{formatINR(item.unitPrice)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="cart-summary">
                    <div className="summary-row">
                      <span>Subtotal</span>
                      <span>{formatINR(subtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="summary-row summary-row--discount">
                        <span>Promo ({appliedPromo})</span>
                        <span>−{formatINR(discountAmount)}</span>
                      </div>
                    )}
                    <div className="summary-row summary-row--total">
                      <span>Payable Now</span>
                      <span>{formatINR(totalAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="checkout-actions">
                <div className="secure-note">
                  <Lock size={14} />
                  <span>256-bit encrypted checkout • Instant file &amp; key delivery</span>
                </div>

                <div className="checkout-btn-group">
                  {hasRazorpayKey && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={processing}
                      onClick={() => {
                        if (validateBilling()) {
                          finalizeOrder('demo');
                        }
                      }}
                    >
                      Simulate Demo Order
                    </button>
                  )}

                  <button type="submit" className="btn-primary btn-lg" disabled={processing}>
                    <CreditCard size={17} />
                    <span>
                      {processing
                        ? 'Processing...'
                        : hasRazorpayKey
                          ? `Pay ${formatINR(totalAmount)} via Razorpay`
                          : `Complete Demo Payment (${formatINR(totalAmount)})`}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div className="checkout-success">
            <div className="success-hero">
              <div className="success-icon">
                <CheckCircle2 size={36} />
              </div>
              <div>
                <span className="section-kicker">Order Confirmed • {completedOrder.orderId}</span>
                <h2>Your Digital Assets Are Ready!</h2>
                <p>
                  Receipt &amp; license keys issued to <strong>{completedOrder.customerEmail}</strong> (
                  {completedOrder.paymentMethod === 'razorpay'
                    ? `Razorpay ID: ${completedOrder.razorpayPaymentId}`
                    : 'Demo Test Payment'}
                  ).
                </p>
              </div>
            </div>

            <div className="download-cards">
              {completedOrder.items.map((item) => (
                <div key={item.product.id} className="download-card">
                  <div className="download-card-head">
                    <div>
                      <strong>{item.product.title}</strong>
                      <span className="muted">
                        {item.license.toUpperCase()} LICENSE • {item.product.version} •{' '}
                        {item.product.fileSize}
                      </span>
                    </div>
                    <span className="download-price">{formatINR(item.unitPrice)}</span>
                  </div>

                  <div className="license-key-bar">
                    <code>{item.licenseKey}</code>
                    <button
                      type="button"
                      className="btn-chip"
                      onClick={() => handleCopyKey(item.licenseKey)}
                    >
                      {copiedKey === item.licenseKey ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === item.licenseKey ? 'Copied' : 'Copy Key'}</span>
                    </button>
                  </div>

                  <div className="download-btn-row">
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => downloadProduct3DMesh(item)}
                    >
                      <Download size={15} />
                      <span>
                        {item.product.downloadUrl
                          ? 'Download Product File'
                          : 'Download 3D Asset (.OBJ)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        downloadProductManifest(item, completedOrder, settings.brandName)
                      }
                    >
                      <FileText size={15} />
                      <span>Download License (.TXT)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="success-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => downloadOrderReceiptJson(completedOrder, settings.brandName)}
              >
                <Sparkles size={15} />
                <span>Export Receipt (.JSON)</span>
              </button>

              <button type="button" className="btn-primary" onClick={onClose}>
                Back to Store
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
