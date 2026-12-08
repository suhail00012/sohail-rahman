import React, { useState } from 'react';
import { Check, Copy, Download, FileText, PackageCheck, X } from 'lucide-react';
import { formatINR } from '../config/brand';
import { Order } from '../types/store';
import {
  downloadOrderReceiptJson,
  downloadProduct3DMesh,
  downloadProductManifest,
} from '../utils/exportDownload';

interface DownloadsModalProps {
  isOpen: boolean;
  orders: Order[];
  brandName: string;
  onClose: () => void;
}

export const DownloadsModal: React.FC<DownloadsModalProps> = ({
  isOpen,
  orders,
  brandName,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState('');

  if (!isOpen) return null;

  const handleCopy = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setCopiedKey(key);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="My Downloads"
    >
      <div className="modal-panel modal-panel--downloads" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close downloads">
          <X size={20} />
        </button>

        <div className="settings-header">
          <span className="section-kicker">Purchased Library</span>
          <h2>Your Downloads &amp; License Keys</h2>
          <p>Access every digital product, license certificate, and 3D model you have unlocked.</p>
        </div>

        {orders.length === 0 ? (
          <div className="empty-catalog">
            <PackageCheck size={32} />
            <p>No completed orders yet. Complete a checkout to unlock instant downloads here.</p>
          </div>
        ) : (
          <div className="orders-stack">
            {orders.map((order) => (
              <div key={order.orderId} className="order-group-card">
                <div className="order-group-head">
                  <div>
                    <strong>{order.orderId}</strong>
                    <span className="muted">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {order.paymentMethod === 'razorpay' ? 'Razorpay' : 'Demo Checkout'}
                    </span>
                  </div>
                  <div className="order-group-actions">
                    <span className="download-price">{formatINR(order.totalAmount)}</span>
                    <button
                      type="button"
                      className="btn-chip"
                      onClick={() => downloadOrderReceiptJson(order, brandName)}
                    >
                      Receipt .JSON
                    </button>
                  </div>
                </div>

                <div className="download-cards">
                  {order.items.map((item) => (
                    <div key={`${order.orderId}-${item.product.id}`} className="download-card">
                      <div className="download-card-head">
                        <div>
                          <strong>{item.product.title}</strong>
                          <span className="muted">
                            {item.license.toUpperCase()} · {item.product.version}
                          </span>
                        </div>
                        <div className="license-key-inline">
                          <code>{item.licenseKey}</code>
                          <button
                            type="button"
                            className="btn-icon-sm"
                            onClick={() => handleCopy(item.licenseKey)}
                            aria-label="Copy license key"
                          >
                            {copiedKey === item.licenseKey ? (
                              <Check size={13} />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="download-btn-row">
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => downloadProduct3DMesh(item)}
                        >
                          <Download size={14} />
                          <span>
                            {item.product.downloadUrl ? 'Download File' : 'Download 3D (.OBJ)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => downloadProductManifest(item, order, brandName)}
                        >
                          <FileText size={14} />
                          <span>License (.TXT)</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
