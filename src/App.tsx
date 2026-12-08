import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminProductsModal } from './components/AdminProductsModal';
import { AuthModal, AuthTab } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutModal } from './components/CheckoutModal';
import { DownloadsModal } from './components/DownloadsModal';
import { FeaturesFooter } from './components/FeaturesFooter';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductModal } from './components/ProductModal';
import { StoreSettingsModal } from './components/StoreSettingsModal';
import { DEFAULT_STORE_SETTINGS, getLicensePrice } from './config/brand';
import { DEFAULT_PRODUCTS } from './data/products';
import { SpatialBackdropCanvas } from './three/SpatialBackdropCanvas';
import {
  AuthSession,
  CartItem,
  LicenseTier,
  Order,
  Product,
  ProductCategory,
  SortOption,
  StoreSettings,
} from './types/store';
import { getSession, logoutSession } from './utils/auth';

const STORAGE_KEYS = {
  products: 'mks_products_v1',
  catalogSeededV3: 'mks_catalog_v3_seeded',
  settings: 'mks_settings_v1',
  cart: 'mks_cart_v1',
  orders: 'mks_orders_v1',
  theme: 'mks_theme_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialSettings(): StoreSettings {
  const saved = readStorage<StoreSettings | null>(STORAGE_KEYS.settings, null);
  if (!saved) return DEFAULT_STORE_SETTINGS;

  const isLegacyBrand =
    saved.brandName === 'Mukesh Kumar Studio' ||
    saved.brandName.includes('Mukesh') ||
    saved.shortName === 'MKS' ||
    saved.supportEmail === 'hello@mukeshkumar.studio' ||
    saved.tagline?.includes('Mukesh');

  if (!isLegacyBrand) return saved;

  return {
    ...saved,
    brandName:
      saved.brandName === 'Mukesh Kumar Studio' || saved.brandName.includes('Mukesh')
        ? DEFAULT_STORE_SETTINGS.brandName
        : saved.brandName,
    shortName: saved.shortName === 'MKS' ? DEFAULT_STORE_SETTINGS.shortName : saved.shortName,
    tagline: saved.tagline?.includes('Mukesh')
      ? DEFAULT_STORE_SETTINGS.tagline
      : saved.tagline,
    supportEmail:
      saved.supportEmail === 'hello@mukeshkumar.studio'
        ? DEFAULT_STORE_SETTINGS.supportEmail
        : saved.supportEmail,
  };
}

function loadInitialProducts(): Product[] {
  const saved = readStorage<Product[] | null>(STORAGE_KEYS.products, null);
  if (!saved) {
    try {
      localStorage.setItem(STORAGE_KEYS.catalogSeededV3, '1');
    } catch {
      // ignore
    }
    return DEFAULT_PRODUCTS;
  }

  const defaultById = new Map(DEFAULT_PRODUCTS.map((p) => [p.id, p]));
  const hydrated = saved.map((item) => {
    const def = defaultById.get(item.id);
    if (!def) return item;
    return {
      ...item,
      downloadUrl: item.downloadUrl || def.downloadUrl,
      downloadFileName: item.downloadFileName || def.downloadFileName,
    };
  });

  const seededV3 = localStorage.getItem(STORAGE_KEYS.catalogSeededV3) === '1';
  if (!seededV3) {
    const existingIds = new Set(hydrated.map((p) => p.id));
    for (const def of DEFAULT_PRODUCTS) {
      if (!existingIds.has(def.id)) {
        hydrated.push(def);
      }
    }
    try {
      localStorage.setItem(STORAGE_KEYS.catalogSeededV3, '1');
    } catch {
      // ignore
    }
  }

  return hydrated;
}

type PendingAdminTarget = 'products' | 'settings' | null;

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStorage<'dark' | 'light'>(STORAGE_KEYS.theme, 'dark')
  );
  const [products, setProducts] = useState<Product[]>(loadInitialProducts);
  const [settings, setSettings] = useState<StoreSettings>(loadInitialSettings);
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.orders, [])
  );
  const [session, setSession] = useState<AuthSession | null>(() => getSession());

  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [appliedPromo, setAppliedPromo] = useState('');

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDownloadsOpen, setIsDownloadsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthTab>('user-login');
  const [authHint, setAuthHint] = useState<string>('');
  const [pendingAdminTarget, setPendingAdminTarget] = useState<PendingAdminTarget>(null);
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    document.title = `${settings.brandName} — Interactive 3D Digital Products Store`;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      showToast('Storage quota full — large file not persisted');
    }
  }, [products, showToast]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);

  const isAdmin = session?.role === 'admin';

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const p = products.find((prod) => prod.id === item.productId);
      if (!p) return sum;
      return sum + getLicensePrice(p.price, item.license);
    }, 0);
  }, [cart, products]);

  const openProtectedAdmin = (target: 'products' | 'settings') => {
    if (session?.role === 'admin') {
      if (target === 'products') setIsAdminOpen(true);
      else setIsSettingsOpen(true);
      return;
    }
    setPendingAdminTarget(target);
    setAuthInitialTab('admin');
    setAuthHint(
      target === 'products'
        ? 'Sign in as Owner Admin to add, edit, or delete store products.'
        : 'Sign in as Owner Admin to configure branding and Razorpay keys.'
    );
    setIsAuthOpen(true);
  };

  const openAccountModal = () => {
    setPendingAdminTarget(null);
    setAuthInitialTab('user-login');
    setAuthHint('');
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (nextSession: AuthSession) => {
    setSession(nextSession);
    setIsAuthOpen(false);
    setAuthHint('');
    showToast(
      nextSession.role === 'admin'
        ? `Signed in as Owner Admin (${nextSession.name})`
        : `Welcome, ${nextSession.name}!`
    );

    if (nextSession.role === 'admin' && pendingAdminTarget) {
      if (pendingAdminTarget === 'products') setIsAdminOpen(true);
      if (pendingAdminTarget === 'settings') setIsSettingsOpen(true);
    }
    setPendingAdminTarget(null);
  };

  const handleLogout = () => {
    logoutSession();
    setSession(null);
    setIsAdminOpen(false);
    setIsSettingsOpen(false);
    setIsAuthOpen(false);
    setPendingAdminTarget(null);
    showToast('Signed out');
  };

  const handleAddToCart = (product: Product, license: LicenseTier = 'personal') => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) => (i.productId === product.id ? { ...i, license } : i));
      }
      return [...prev, { productId: product.id, license }];
    });
    showToast(`Added "${product.title}" to cart`);
  };

  const handleBuyNow = (product: Product, license: LicenseTier) => {
    setCart((prev) => {
      const exists = prev.some((i) => i.productId === product.id);
      if (exists) {
        return prev.map((i) => (i.productId === product.id ? { ...i, license } : i));
      }
      return [...prev, { productId: product.id, license }];
    });
    setInspectedProduct(null);
    setIsCheckoutOpen(true);
  };

  const handleUpdateLicense = (productId: string, license: LicenseTier) => {
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, license } : i)));
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleCompleteOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setAppliedPromo('');
    showToast(`Order ${order.orderId} confirmed!`);
  };

  const handleSaveProduct = (product: Product) => {
    if (!isAdmin) return;
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
    showToast(`Saved "${product.title}"`);
  };

  const handleDeleteProduct = (productId: string) => {
    if (!isAdmin) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    if (inspectedProduct?.id === productId) {
      setInspectedProduct(null);
    }
    showToast('Product removed from catalog');
  };

  const handleResetDefaultProducts = () => {
    if (!isAdmin) return;
    setProducts(DEFAULT_PRODUCTS);
    showToast('Restored default catalog');
  };

  return (
    <div id="top" className="app-shell">
      <SpatialBackdropCanvas theme={theme} />
      <Header
        settings={settings}
        session={session}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        cartCount={cart.length}
        cartTotal={cartTotal}
        orderCount={orders.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenDownloads={() => setIsDownloadsOpen(true)}
        onOpenAdmin={() => openProtectedAdmin('products')}
        onOpenSettings={() => openProtectedAdmin('settings')}
        onOpenAuth={openAccountModal}
      />

      <main>
        <HeroSection
          products={products}
          onInspectProduct={(p) => setInspectedProduct(p)}
          onSelectCategory={(cat) => setSelectedCategory(cat)}
        />

        <CatalogSection
          products={products}
          cart={cart}
          isAdmin={isAdmin}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onCategoryChange={setSelectedCategory}
          onSearchChange={setSearchQuery}
          onSortChange={setSortBy}
          onInspectProduct={(p) => setInspectedProduct(p)}
          onAddToCart={(p) => handleAddToCart(p, 'personal')}
          onOpenAdmin={() => openProtectedAdmin('products')}
        />

        <FeaturesFooter
          settings={settings}
          isAdmin={isAdmin}
          onOpenAdmin={() => openProtectedAdmin('products')}
          onOpenSettings={() => openProtectedAdmin('settings')}
        />
      </main>

      <ProductModal
        product={inspectedProduct}
        inCart={
          inspectedProduct ? cart.some((c) => c.productId === inspectedProduct.id) : false
        }
        onClose={() => setInspectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        products={products}
        appliedPromo={appliedPromo}
        onApplyPromo={setAppliedPromo}
        onClose={() => setIsCartOpen(false)}
        onUpdateLicense={handleUpdateLicense}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        cart={cart}
        products={products}
        appliedPromo={appliedPromo}
        settings={settings}
        session={session}
        onClose={() => setIsCheckoutOpen(false)}
        onOpenSettings={() => {
          setIsCheckoutOpen(false);
          openProtectedAdmin('settings');
        }}
        onOpenAuth={() => {
          setIsCheckoutOpen(false);
          openAccountModal();
        }}
        onCompleteOrder={handleCompleteOrder}
      />

      {isAdmin && (
        <AdminProductsModal
          isOpen={isAdminOpen}
          products={products}
          onClose={() => setIsAdminOpen(false)}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onResetDefaults={handleResetDefaultProducts}
        />
      )}

      {isAdmin && (
        <StoreSettingsModal
          isOpen={isSettingsOpen}
          settings={settings}
          session={session}
          onClose={() => setIsSettingsOpen(false)}
          onSaveSettings={(next) => {
            setSettings(next);
            showToast('Store & Razorpay settings saved');
          }}
        />
      )}

      <DownloadsModal
        isOpen={isDownloadsOpen}
        orders={orders}
        brandName={settings.brandName}
        session={session}
        onClose={() => setIsDownloadsOpen(false)}
        onOpenAuth={openAccountModal}
        onLogout={handleLogout}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialTab={authInitialTab}
        contextHint={authHint}
        session={session}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingAdminTarget(null);
          setAuthHint('');
        }}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onOpenDownloads={() => setIsDownloadsOpen(true)}
        onOpenAdminProducts={() => openProtectedAdmin('products')}
        onOpenStoreSettings={() => openProtectedAdmin('settings')}
      />

      {toast && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
