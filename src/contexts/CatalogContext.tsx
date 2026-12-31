import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { comics as seed } from '../data/comics';
import type { Comic } from './CartContext';

interface CatalogState {
  comics: Comic[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}

const CatalogContext = createContext<CatalogState | undefined>(undefined);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [comics, setComics] = useState<Comic[]>(seed.map(comic => ({ ...comic, stock: 0 })));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/catalog');
      if (!response.ok) throw new Error();
      setComics(await response.json());
      setError('');
    } catch {
      setError('The live catalog is unavailable. Please try again.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);
  return <CatalogContext.Provider value={{ comics, loading, error, refresh }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('CatalogProvider is required.');
  return context;
}
