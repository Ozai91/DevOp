import React, { createContext, useContext, useEffect, useReducer, useState, ReactNode } from 'react';
import { comics } from '../data/comics';
import { useCatalog } from './CatalogContext';

interface Comic {
  id: number;
  title: string;
  publisher: string;
  price: number;
  image: string;
  author: string;
  issue: string;
  description: string;
  stock?: number;
}

interface CartItem extends Comic {
  quantity: number;
}

interface CartState {
  items: CartItem[];
  total: number;
}

type CartAction = 
  | { type: 'ADD_TO_CART'; payload: Comic }
  | { type: 'REMOVE_FROM_CART'; payload: number }
  | { type: 'UPDATE_QUANTITY'; payload: { id: number; quantity: number } }
  | { type: 'SYNC_CATALOG'; payload: Comic[] }
  | { type: 'CLEAR_CART' };

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'SYNC_CATALOG': {
      const items = state.items.flatMap(item => {
        const current = action.payload.find(comic => comic.id === item.id);
        return current ? [{ ...current, quantity: item.quantity }] : [];
      });
      return { items, total: items.reduce((sum, item) => sum + item.price * item.quantity, 0) };
    }
    case 'ADD_TO_CART': {
      const existingItem = state.items.find(item => item.id === action.payload.id);
      
      if (existingItem) {
        const updatedItems = state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
        return {
          items: updatedItems,
          total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        };
      } else {
        const newItems = [...state.items, { ...action.payload, quantity: 1 }];
        return {
          items: newItems,
          total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        };
      }
    }
    case 'REMOVE_FROM_CART': {
      const filteredItems = state.items.filter(item => item.id !== action.payload);
      return {
        items: filteredItems,
        total: filteredItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      };
    }
    case 'UPDATE_QUANTITY': {
      const updatedItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: Math.max(0, action.payload.quantity) }
          : item
      ).filter(item => item.quantity > 0);
      
      return {
        items: updatedItems,
        total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      };
    }
    case 'CLEAR_CART':
      return { items: [], total: 0 };
    default:
      return state;
  }
};

interface CartContextType {
  state: CartState;
  addToCart: (comic: Comic) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  notice: string;
  dismissNotice: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const catalog = useCatalog();
  const [state, dispatch] = useReducer(cartReducer, undefined, (): CartState => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem('comic-central-cart') || '[]');
      if (!Array.isArray(saved)) return { items: [], total: 0 };
      const items: CartItem[] = [];
      for (const entry of saved) {
        const snapshot = entry?.comic;
        const validSnapshot = snapshot && snapshot.id === entry.id && Number.isInteger(snapshot.id) &&
          typeof snapshot.title === 'string' && typeof snapshot.publisher === 'string' &&
          typeof snapshot.author === 'string' && typeof snapshot.issue === 'string' &&
          typeof snapshot.image === 'string' && typeof snapshot.description === 'string' &&
          Number.isFinite(snapshot.price) && snapshot.price > 0;
        const comic = validSnapshot ? snapshot as Comic : comics.find(c => c.id === entry?.id);
        if (comic && Number.isInteger(entry.quantity) && entry.quantity > 0 && entry.quantity <= 99 && !items.some(i => i.id === comic.id)) {
          items.push({ ...comic, quantity: entry.quantity });
        }
      }
      return { items, total: items.reduce((sum, item) => sum + item.price * item.quantity, 0) };
    } catch { return { items: [], total: 0 }; }
  });
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!catalog.loading && !catalog.error) dispatch({ type: 'SYNC_CATALOG', payload: catalog.comics });
  }, [catalog.comics, catalog.loading, catalog.error]);

  useEffect(() => {
    try {
      localStorage.setItem('comic-central-cart', JSON.stringify(state.items.map(({ quantity, ...comic }) => ({ id: comic.id, quantity, comic }))));
    } catch { /* The cart still works for this session. */ }
  }, [state.items]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const addToCart = (comic: Comic) => {
    const limit = Math.min(99, comic.stock ?? 0);
    if (catalog.loading || catalog.error || (state.items.find(item => item.id === comic.id)?.quantity ?? 0) >= limit) {
      setNotice('No more copies are currently available.');
      return;
    }
    dispatch({ type: 'ADD_TO_CART', payload: comic });
    setNotice(`${comic.title} added to your cart.`);
  };

  const removeFromCart = (id: number) => {
    dispatch({ type: 'REMOVE_FROM_CART', payload: id });
  };

  const updateQuantity = (id: number, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity: Math.min(99, Math.max(0, Math.floor(quantity))) } });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  return (
    <CartContext.Provider value={{
      state,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      notice,
      dismissNotice: () => setNotice('')
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export type { Comic, CartItem };
