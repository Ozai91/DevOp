import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { CartProvider, useCart } from './contexts/CartContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ContactPage } from './pages/ContactPage';
import { CartPage } from './pages/CartPage';
import { ComicDetailPage } from './pages/ComicDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AboutPage, NotFoundPage } from './pages/InfoPages';
import { useLocation } from 'react-router-dom';
import { CatalogProvider, useCatalog } from './contexts/CatalogContext';

function PageEffects() {
  const { pathname } = useLocation();
  const { notice, dismissNotice } = useCart();
  const { error, refresh } = useCatalog();
  React.useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <>
    {error && <div className="catalog-error" role="alert">{error} <button onClick={() => void refresh()}>Retry</button></div>}
    {notice && <div className="cart-notice" role="status"><span>{notice}</span><button onClick={dismissNotice} aria-label="Dismiss notification">×</button></div>}
  </>;
}

export default function App() {
  return (
    <ThemeProvider>
      <CatalogProvider><CartProvider>
        <Router>
          <div className="min-h-screen flex flex-col bg-background text-foreground">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/comic/:id" element={<ComicDetailPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
            <PageEffects />
          </div>
        </Router>
      </CartProvider></CatalogProvider>
    </ThemeProvider>
  );
}
