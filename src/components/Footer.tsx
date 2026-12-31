import React from 'react';
import { Link } from 'react-router-dom';
import { Book, Mail } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';

export const Footer = () => {
  const { comics } = useCatalog();
  const publishers = [...new Set(comics.map(comic => comic.publisher))];
  return (
    <footer className="bg-background border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="flex items-center space-x-2 mb-4">
              <Book className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-foreground">Comic Central</span>
            </Link>
            <p className="text-muted-foreground">A curated comic collection for readers and collectors.</p>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">Comics</Link></li>
              <li><Link to="/contact">Contact</Link></li>
              <li><Link to="/about">About Us</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Publishers</h3>
            <ul className="space-y-2 text-muted-foreground">
              {publishers.map(publisher => <li key={publisher}><Link to={'/products?publisher=' + encodeURIComponent(publisher)}>{publisher}</Link></li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Contact Info</h3>
            <div className="space-y-3 text-muted-foreground">
              <div className="flex items-center space-x-2"><Mail className="h-4 w-4" /><Link to="/contact">Contact the store</Link></div>
              <p>Shipping within the United States.</p>
            </div>
          </div>
        </div>
        <div className="border-t border-border mt-8 pt-8 text-center text-muted-foreground">
          © {new Date().getFullYear()} Comic Central. All rights reserved.
        </div>
      </div>
    </footer>
  );
};
