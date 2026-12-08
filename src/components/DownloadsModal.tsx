import React from 'react';
import { LogIn, LogOut, PackageCheck, ShieldCheck, User, X } from 'lucide-react';
import { formatINR } from '../config/brand';
import { AuthSession, Order } from '../types/store';
import { downloadOrderReceiptJson } from '../utils/exportDownload';
import { PurchasedItemCard } from './PurchasedItemCard';

interface DownloadsModalProps {
  isOpen: boolean;
  orders: Order[];
  brandName: string;
  session: AuthSession | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const DownloadsModal: React.FC<DownloadsModalProps> = ({
  isOpen,
  orders,
  brandName,
  session,
  onClose,
  onOpenAuth,
  onLogout,
}) => {
  if (!isOpen) return null;

  const visibleOrders =
    session && session.role === 'user'
      ? orders.filter(
          (o) => o.customerEmail.trim().toLowerCase() === session.email.trim().toLowerCase()
        )
      : orders;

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

        <div className="account-strip">
          {session ? (
            <>
              <div className="account-strip-info">
                {session.role === 'admin' ? <ShieldCheck size={16} /> : <User size={16} />}
                <span>
                  <strong>{session.name}</strong> ({session.email})
                </span>
                <span className={`role-badge role-badge--${session.role}`}>
                  {session.role === 'admin' ? 'Admin · All Orders' : 'Account Orders'}
                </span>
              </div>
              <button type="button" className="btn-chip" onClick={onLogout}>
                <LogOut size={13} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <div className="account-strip-info">
                <User size={16} />
                <span>Viewing local browser orders. Sign in to view your account purchases.</span>
              </div>
              <button
                type="button"
                className="btn-chip"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
              >
                <LogIn size={13} />
                <span>Sign In</span>
              </button>
            </>
          )}
        </div>

        {visibleOrders.length === 0 ? (
          <div className="empty-catalog">
            <PackageCheck size={32} />
            <p>
              {session?.role === 'user'
                ? `No orders found for ${session.email} yet. Purchases made with your account email appear here.`
                : 'No completed orders yet. Complete a checkout to unlock instant downloads here.'}
            </p>
          </div>
        ) : (
          <div className="orders-stack">
            {visibleOrders.map((order) => (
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
                      · {order.customerEmail} ·{' '}
                      {order.paymentMethod === 'razorpay' ? 'Razorpay' : 'Demo Checkout'}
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
