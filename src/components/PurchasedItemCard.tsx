import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Link as LinkIcon,
} from 'lucide-react';
import { formatINR } from '../config/brand';
import { Order, PurchasedItem } from '../types/store';
import {
  downloadProduct3DMesh,
  downloadProductManifest,
  isExternalLink,
  resolveDownloadLink,
} from '../utils/exportDownload';

interface PurchasedItemCardProps {
  item: PurchasedItem;
  order: Order;
  brandName: string;
}

export const PurchasedItemCard: React.FC<PurchasedItemCardProps> = ({
  item,
  order,
  brandName,
}) => {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const directLink = resolveDownloadLink(item.product);
  const external = isExternalLink(directLink);

  const copyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback still shows feedback if clipboard API is restricted
    }
    onDone();
  };

  return (
    <div className="download-card">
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
        <div className="key-meta">
          <span className="bar-tag">LICENSE KEY</span>
          <code>{item.licenseKey}</code>
        </div>
        <button
          type="button"
          className="btn-chip"
          onClick={() =>
            copyText(item.licenseKey, () => {
              setCopiedKey(true);
              setTimeout(() => setCopiedKey(false), 1800);
            })
          }
        >
          {copiedKey ? <Check size={13} /> : <Copy size={13} />}
          <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
        </button>
      </div>

      {directLink && (
        <div className="direct-link-bar">
          <div className="direct-link-text">
            <span className="bar-tag">
              <LinkIcon size={11} /> {external ? 'DRIVE / EXTERNAL LINK' : 'DIRECT LINK'}
            </span>
            <code title={directLink}>{directLink}</code>
          </div>
          <div className="direct-link-actions">
            <button
              type="button"
              className="btn-chip"
              onClick={() =>
                copyText(directLink, () => {
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1800);
                })
              }
            >
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
            <a
              href={directLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-chip"
            >
              <ExternalLink size={13} />
              <span>Open Link</span>
            </a>
          </div>
        </div>
      )}

      <div className="download-btn-row">
        <button
          type="button"
          className="btn-primary btn-sm"
          onClick={() => downloadProduct3DMesh(item)}
        >
          <Download size={15} />
          <span>
            {item.product.downloadUrl
              ? external
                ? 'Open & Download File Now'
                : 'Download File Now'
              : 'Download 3D Asset (.OBJ)'}
          </span>
        </button>

        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => downloadProductManifest(item, order, brandName)}
        >
          <FileText size={15} />
          <span>License (.TXT)</span>
        </button>
      </div>
    </div>
  );
};
