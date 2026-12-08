import React from 'react';
import { PackageCheck, X } from 'lucide-react';
import { formatINR } from '../config/brand';
import { Order } from '../types/store';
import { downloadOrderReceiptJson } from '../utils/exportDownload';
import { PurchasedItemCard } from './PurchasedItemCard';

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
  if (!isOpen) return null;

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
          <p>
            Access every digital product bundle, direct/Drive link, license certificate, and 3D
            asset you have unlocked.
          </p>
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
                    <PurchasedItemCard
                      key={`${order.orderId}-${item.product.id}`}
                      item={item}
                      order={order}
                      brandName={brandName}
                    />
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
