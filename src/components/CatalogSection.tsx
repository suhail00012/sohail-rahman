import React, { useMemo } from 'react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORY_META } from '../data/products';
import { CartItem, Product, ProductCategory, SortOption } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  products: Product[];
  cart: CartItem[];
  isAdmin: boolean;
  selectedCategory: 'all' | ProductCategory;
  searchQuery: string;
  sortBy: SortOption;
  onCategoryChange: (cat: 'all' | ProductCategory) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortOption) => void;
  onInspectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOpenAdmin: () => void;
}

const CATEGORIES: Array<'all' | ProductCategory> = [
  'all',
  'ui-kits',
  'courses',
  'templates',
  '3d-assets',
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  cart,
  isAdmin,
  selectedCategory,
  searchQuery,
  sortBy,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onInspectProduct,
  onAddToCart,
  onOpenAdmin,
}) => {
  const counts = useMemo(() => {
    const map: Record<'all' | ProductCategory, number> = {
      all: products.length,
      'ui-kits': 0,
      courses: 0,
      templates: 0,
      '3d-assets': 0,
    };
    for (const p of products) {
      map[p.category] += 1;
    }
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.formats.some((f) => f.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  const cartIds = useMemo(() => new Set(cart.map((c) => c.productId)), [cart]);

  return (
    <section id="catalog" className="catalog-section">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-kicker">Interactive Storefront</span>
            <h2 className="section-title">Digital Products Library</h2>
            <p className="section-subtitle">{CATEGORY_META[selectedCategory].description}</p>
          </div>

          {isAdmin && (
            <button type="button" className="btn-secondary btn-sm" onClick={onOpenAdmin}>
              <Plus size={16} />
              <span>Add / Manage Products</span>
            </button>
          )}
        </div>

        <div className="catalog-toolbar">
          <div className="category-pills" role="tablist" aria-label="Product Categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`cat-pill ${selectedCategory === cat ? 'is-active' : ''}`}
                onClick={() => onCategoryChange(cat)}
              >
                <span>{CATEGORY_META[cat].shortLabel}</span>
                <span className="cat-count">{counts[cat]}</span>
              </button>
            ))}
          </div>

          <div className="catalog-controls">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search UI kits, GLB, Figma, courses..."
                aria-label="Search digital products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="sort-box">
              <SlidersHorizontal size={15} />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                aria-label="Sort products"
              >
                <option value="featured">Featured</option>
                <option value="rating">Top Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="empty-catalog">
            <p>No digital products matched your filter or search query.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                onCategoryChange('all');
                onSearchChange('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                inCart={cartIds.has(product.id)}
                onInspect={onInspectProduct}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
