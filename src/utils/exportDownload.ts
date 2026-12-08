import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { formatINR } from '../config/brand';
import { buildProductModel, disposeObject3D } from '../three/proceduralModels';
import { Order, Product, PurchasedItem } from '../types/store';

function triggerBlobDownload(filename: string, content: BlobPart, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Resolves a product's downloadUrl to a full shareable/clickable URL.
 * Returns null when the product uses procedural .OBJ export instead of a file/link.
 */
export function resolveDownloadLink(product: Product): string | null {
  const raw = product.downloadUrl?.trim();
  if (!raw) return null;
  if (raw.startsWith('data:')) return null;
  if (typeof window === 'undefined') return raw;
  try {
    return new URL(raw, window.location.href).href;
  } catch {
    return raw;
  }
}

export function isExternalLink(url: string | null): boolean {
  if (!url) return false;
  if (typeof window === 'undefined') return /^https?:\/\//i.test(url);
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.origin !== window.location.origin;
  } catch {
    return /^https?:\/\//i.test(url);
  }
}

export function downloadProduct3DMesh(item: PurchasedItem) {
  const { product } = item;
  const rawUrl = product.downloadUrl?.trim();

  if (rawUrl) {
    if (rawUrl.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = rawUrl;
      a.download = product.downloadFileName || `${product.slug}-bundle`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    const resolved = resolveDownloadLink(product) || rawUrl;
    if (isExternalLink(resolved)) {
      window.open(resolved, '_blank', 'noopener,noreferrer');
      return;
    }

    const a = document.createElement('a');
    a.href = resolved;
    a.download = product.downloadFileName || `${product.slug}-bundle.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // Fallback for custom products with no URL/file: export procedural Three.js .OBJ
  const assembly = buildProductModel(product.modelType, product.colors);
  assembly.group.updateMatrixWorld(true);
  const exporter = new OBJExporter();
  const objText = exporter.parse(assembly.group);
  disposeObject3D(assembly.group);

  triggerBlobDownload(`${product.slug}-3d-model.obj`, objText, 'text/plain;charset=utf-8');
}

export function downloadProductManifest(item: PurchasedItem, order: Order, brandName: string) {
  const { product, license, licenseKey, unitPrice } = item;
  const resolvedLink = resolveDownloadLink(product);
  const content = [
    '============================================================',
    `  ${brandName.toUpperCase()} — DIGITAL PRODUCT LICENSE & MANIFEST`,
    '============================================================',
    '',
    `Order ID       : ${order.orderId}`,
    `Purchase Date  : ${new Date(order.createdAt).toLocaleString('en-IN')}`,
    `Buyer          : ${order.customerName} (${order.customerEmail})`,
    `Payment Method : ${order.paymentMethod === 'razorpay' ? 'Razorpay' : 'Demo Test Checkout'}`,
    order.razorpayPaymentId ? `Payment Ref    : ${order.razorpayPaymentId}` : null,
    '',
    '------------------------------------------------------------',
    `Product        : ${product.title}`,
    `Version        : ${product.version}`,
    `Category       : ${product.category}`,
    `License Tier   : ${license.toUpperCase()}`,
    `License Key    : ${licenseKey}`,
    `Amount Paid    : ${formatINR(unitPrice)}`,
    `Formats        : ${product.formats.join(', ')}`,
    resolvedLink ? `Direct Link    : ${resolvedLink}` : null,
    '------------------------------------------------------------',
    '',
    'INCLUDED HIGHLIGHTS:',
    ...product.highlights.map((h) => `  • ${h}`),
    '',
    'LICENSE TERMS:',
    license === 'commercial'
      ? '  Grants commercial & client-work usage for teams up to 10 seats.'
      : '  Grants single-creator personal & portfolio usage rights.',
    '',
    `Thank you for supporting ${brandName}!`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  triggerBlobDownload(`${product.slug}-license-${license}.txt`, content, 'text/plain;charset=utf-8');
}

export function downloadOrderReceiptJson(order: Order, brandName: string) {
  const payload = {
    issuer: brandName,
    orderId: order.orderId,
    createdAt: order.createdAt,
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone || undefined,
    },
    currency: 'INR',
    paymentMethod: order.paymentMethod,
    razorpayPaymentId: order.razorpayPaymentId,
    promoCode: order.promoCode,
    discountAmount: order.discountAmount,
    totalAmount: order.totalAmount,
    items: order.items.map((item) => ({
      id: item.product.id,
      title: item.product.title,
      version: item.product.version,
      license: item.license,
      licenseKey: item.licenseKey,
      unitPriceINR: item.unitPrice,
      formats: item.product.formats,
      downloadLink: resolveDownloadLink(item.product) || undefined,
    })),
  };

  triggerBlobDownload(
    `${order.orderId}-receipt.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}
