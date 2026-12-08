import React, { useState } from 'react';
import {
  Edit3,
  Link as LinkIcon,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatINR } from '../config/brand';
import { CATEGORY_META, MODEL_TYPE_OPTIONS } from '../data/products';
import { ModelType, Product, ProductCategory } from '../types/store';

interface AdminProductsModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onResetDefaults: () => void;
}

interface ProductDraft {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  price: string;
  originalPrice: string;
  version: string;
  fileSize: string;
  formatsText: string;
  highlightsText: string;
  modelType: ModelType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  badge: string;
  downloadUrl: string;
  downloadFileName: string;
}

const COLOR_PRESETS = [
  { name: 'Indigo Cyan', primary: '#6366f1', secondary: '#06b6d4', accent: '#a5b4fc' },
  { name: 'Violet Rose', primary: '#8b5cf6', secondary: '#ec4899', accent: '#f472b6' },
  { name: 'Emerald Sky', primary: '#10b981', secondary: '#0ea5e9', accent: '#6ee7b7' },
  { name: 'Amber Coral', primary: '#f59e0b', secondary: '#ef4444', accent: '#fcd34d' },
];

function emptyDraft(): ProductDraft {
  return {
    id: '',
    title: '',
    tagline: '',
    description: '',
    category: 'ui-kits',
    price: '1499',
    originalPrice: '',
    version: 'v1.0',
    fileSize: '180 MB',
    formatsText: 'Figma, React TSX, GLB',
    highlightsText:
      'Production-ready files with clean structure\nInstant lifetime download & updates\nCommercial-ready licensing option',
    modelType: 'spatial-ui',
    primaryColor: '#6366f1',
    secondaryColor: '#06b6d4',
    accentColor: '#a5b4fc',
    badge: '',
    downloadUrl: '',
    downloadFileName: '',
  };
}

function productToDraft(p: Product): ProductDraft {
  return {
    id: p.id,
    title: p.title,
    tagline: p.tagline,
    description: p.description,
    category: p.category,
    price: String(p.price),
    originalPrice: p.originalPrice ? String(p.originalPrice) : '',
    version: p.version,
    fileSize: p.fileSize,
    formatsText: p.formats.join(', '),
    highlightsText: p.highlights.join('\n'),
    modelType: p.modelType,
    primaryColor: p.colors.primary,
    secondaryColor: p.colors.secondary,
    accentColor: p.colors.accent,
    badge: p.badge || '',
    downloadUrl: p.downloadUrl || '',
    downloadFileName: p.downloadFileName || '',
  };
}

export const AdminProductsModal: React.FC<AdminProductsModalProps> = ({
  isOpen,
  products,
  onClose,
  onSaveProduct,
  onDeleteProduct,
  onResetDefaults,
}) => {
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const startNew = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setErrorMsg('');
    setStatusMsg('');
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setDraft(productToDraft(product));
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setErrorMsg(
        'Browser storage supports uploaded files up to 1.5 MB. For larger ZIPs/courses, paste a cloud Download URL instead.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          downloadUrl: reader.result as string,
          downloadFileName: file.name,
          fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        }));
        setErrorMsg('');
        setStatusMsg(`Attached "${file.name}" for instant download.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    const price = Number(draft.price);

    if (!title) {
      setErrorMsg('Product title is required.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setErrorMsg('Enter a valid INR price (0 or higher).');
      return;
    }

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = editingId || `${slugBase || 'product'}-${Date.now().toString(36)}`;
    const existing = editingId ? products.find((p) => p.id === editingId) : undefined;
    const origPriceNum = draft.originalPrice ? Number(draft.originalPrice) : undefined;

    const product: Product = {
      id,
      slug: existing?.slug || slugBase || id,
      title,
      tagline: draft.tagline.trim() || 'Custom digital product from Sohail Rahman Studio.',
      description:
        draft.description.trim() ||
        draft.tagline.trim() ||
        'Curated digital asset ready for instant download.',
      category: draft.category,
      price: Math.round(price),
      originalPrice:
        origPriceNum && Number.isFinite(origPriceNum) && origPriceNum > price
          ? Math.round(origPriceNum)
          : undefined,
      rating: existing?.rating ?? 5.0,
      reviewCount: existing?.reviewCount ?? 1,
      version: draft.version.trim() || 'v1.0',
      fileSize: draft.fileSize.trim() || '120 MB',
      formats: draft.formatsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: draft.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      modelType: draft.modelType,
      colors: {
        primary: draft.primaryColor,
        secondary: draft.secondaryColor,
        accent: draft.accentColor,
      },
      featured: existing?.featured ?? true,
      badge: draft.badge.trim() || undefined,
      downloadUrl: draft.downloadUrl.trim() || undefined,
      downloadFileName: draft.downloadFileName.trim() || undefined,
    };

    onSaveProduct(product);
    setStatusMsg(editingId ? `Updated "${product.title}"` : `Added "${product.title}" to store`);
    setErrorMsg('');
    if (!editingId) {
      setDraft(emptyDraft());
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Manage Products"
    >
      <div className="modal-panel modal-panel--admin" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close product manager">
          <X size={20} />
        </button>

        <div className="admin-header">
          <div>
            <span className="section-kicker">Store Admin • Persisted in LocalStorage</span>
            <h2>Add &amp; Manage Digital Products</h2>
          </div>
          <div className="admin-header-actions">
            <button type="button" className="btn-secondary btn-sm" onClick={startNew}>
              <Plus size={15} />
              <span>New Product</span>
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                onResetDefaults();
                startNew();
                setStatusMsg('Catalog restored to default products.');
              }}
              title="Restore initial catalog"
            >
              <RotateCcw size={15} />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        <div className="admin-grid">
          {/* Existing Products List */}
          <div className="admin-list-pane">
            <span className="section-label">Catalog ({products.length} items)</span>
            <ul className="admin-product-list">
              {products.map((p) => (
                <li
                  key={p.id}
                  className={`admin-product-row ${editingId === p.id ? 'is-selected' : ''}`}
                >
                  <div
                    className="admin-color-dot"
                    style={{ background: p.colors.primary }}
                    aria-hidden="true"
                  />
                  <div className="admin-row-info">
                    <strong>{p.title}</strong>
                    <span>
                      {CATEGORY_META[p.category].shortLabel} · {formatINR(p.price)}
                    </span>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="btn-icon-sm"
                      onClick={() => startEdit(p)}
                      title="Edit product"
                      aria-label={`Edit ${p.title}`}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon-sm btn-icon-sm--danger"
                      onClick={() => {
                        onDeleteProduct(p.id);
                        if (editingId === p.id) startNew();
                      }}
                      title="Delete product"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Add / Edit Form */}
          <form className="admin-form-pane" onSubmit={handleSubmit}>
            <div className="admin-form-title">
              <h3>{editingId ? 'Edit Product' : 'Create New Digital Product'}</h3>
              {statusMsg && <span className="status-pill">{statusMsg}</span>}
            </div>

            <div className="form-grid-2">
              <label className="form-field">
                <span>Product Title *</span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Prism 3D Icon Pack"
                  required
                />
              </label>

              <label className="form-field">
                <span>Category</span>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as ProductCategory })
                  }
                >
                  <option value="ui-kits">UI Kits</option>
                  <option value="courses">Courses</option>
                  <option value="templates">Templates</option>
                  <option value="3d-assets">3D Assets</option>
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>Short Tagline</span>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                placeholder="1-line summary shown on the product card"
              />
            </label>

            <label className="form-field">
              <span>Full Description</span>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Detailed description shown in the 3D Inspector modal"
              />
            </label>

            <div className="form-grid-3">
              <label className="form-field">
                <span>Price (INR ₹) *</span>
                <input
                  type="number"
                  min={0}
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  required
                />
              </label>

              <label className="form-field">
                <span>Compare-at ₹ (Optional)</span>
                <input
                  type="number"
                  min={0}
                  value={draft.originalPrice}
                  onChange={(e) => setDraft({ ...draft, originalPrice: e.target.value })}
                  placeholder="e.g. 2499"
                />
              </label>

              <label className="form-field">
                <span>Badge (Optional)</span>
                <input
                  type="text"
                  value={draft.badge}
                  onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                  placeholder="e.g. New"
                />
              </label>
            </div>

            <div className="form-grid-2">
              <label className="form-field">
                <span>3D Preview Shape</span>
                <select
                  value={draft.modelType}
                  onChange={(e) =>
                    setDraft({ ...draft, modelType: e.target.value as ModelType })
                  }
                >
                  {MODEL_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Formats (comma-separated)</span>
                <input
                  type="text"
                  value={draft.formatsText}
                  onChange={(e) => setDraft({ ...draft, formatsText: e.target.value })}
                  placeholder="Figma, GLB, React"
                />
              </label>
            </div>

            <div className="color-picker-row">
              <div className="color-inputs">
                <label className="color-swatch-input">
                  <span>Primary</span>
                  <input
                    type="color"
                    value={draft.primaryColor}
                    onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                  />
                </label>
                <label className="color-swatch-input">
                  <span>Secondary</span>
                  <input
                    type="color"
                    value={draft.secondaryColor}
                    onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                  />
                </label>
              </div>
              <div className="color-preset-pills">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className="btn-chip"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        primaryColor: preset.primary,
                        secondaryColor: preset.secondary,
                        accentColor: preset.accent,
                      })
                    }
                  >
                    <span
                      className="mini-dot"
                      style={{ background: preset.primary }}
                      aria-hidden="true"
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="download-attach-box">
              <label className="form-field">
                <span>
                  <LinkIcon size={13} /> Direct Download / Google Drive Link
                </span>
                <input
                  type="text"
                  value={draft.downloadUrl.startsWith('data:') ? `[Attached: ${draft.downloadFileName}]` : draft.downloadUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, downloadUrl: e.target.value, downloadFileName: '' })
                  }
                  placeholder="https://drive.google.com/drive/folders/... or ./downloads/my-pack.zip"
                />
                <small className="field-hint">
                  Buyers receive this direct / Google Drive link immediately after payment (or
                  attach a file / leave blank for auto .OBJ export).
                </small>
              </label>

              <label className="file-upload-btn">
                <Upload size={14} />
                <span>Attach File (&lt;1.5 MB)</span>
                <input type="file" onChange={handleFileAttach} />
              </label>
            </div>

            {errorMsg && <p className="form-error">{errorMsg}</p>}

            <div className="admin-form-footer">
              {editingId && (
                <button type="button" className="btn-secondary" onClick={startNew}>
                  Cancel Edit
                </button>
              )}
              <button type="submit" className="btn-primary">
                <Save size={16} />
                <span>{editingId ? 'Save Changes' : 'Add Product to Store'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
