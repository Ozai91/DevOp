import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, PackageCheck, Sparkles, Truck } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { ComicCard } from '../components/ComicCard';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { Button } from '../components/ui/button';
import { submitToStore, formError } from '../api';

export const HomePage = () => {
  const { comics } = useCatalog();
  const featured = comics.slice(0, 4);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await submitToStore('newsletter', { email });
      setMessage('You are subscribed to Comic Central updates.');
      setEmail('');
    } catch (error) { setMessage(formError(error)); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <section className="store-hero">
        <div className="store-hero-inner">
          <div className="store-hero-copy">
            <span className="store-eyebrow"><span /> COMIC CENTRAL COLLECTION</span>
            <h1>Your next great read starts here.</h1>
            <p>Explore a curated collection of iconic comic books, from legendary heroes to unforgettable stories.</p>
            <div className="hero-actions">
              <Button asChild size="lg" className="hero-primary"><Link to="/products">Browse comics <ArrowRight size={18} /></Link></Button>
              <Link to="/about" className="hero-secondary">About the store</Link>
            </div>
          </div>
          {featured[0] && <div className="hero-art">
            <div className="hero-art-ring" />
            {featured[1] && <div className="hero-cover-back" aria-hidden="true"><ImageWithFallback src={featured[1].image} alt="" /></div>}
            <Link to={'/comic/' + featured[0].id} className="hero-cover-front" aria-label={'View ' + featured[0].title}>
              <ImageWithFallback src={featured[0].image} alt={featured[0].title} />
            </Link>
            <span className="hero-art-caption">FEATURED COLLECTION</span>
          </div>}
        </div>
      </section>
      <section className="store-benefits" aria-label="Store benefits">
        <div className="benefit"><Truck /><div><strong>Free shipping</strong><span>On orders from $50</span></div></div>
        <div className="benefit"><PackageCheck /><div><strong>Careful handling</strong><span>For every collection</span></div></div>
        <div className="benefit"><BookOpen /><div><strong>Curated titles</strong><span>For readers and collectors</span></div></div>
      </section>
      <section className="collection-section">
        <div className="collection-heading">
          <div><span className="section-kicker">THE COLLECTION</span><h2>Featured comics</h2></div>
          <Link to="/products" className="collection-link">View all comics <ArrowRight size={17} /></Link>
        </div>
        <div className="comic-grid">{featured.map(comic => <ComicCard key={comic.id} comic={comic} />)}</div>
      </section>
      <section className="newsletter-section">
        <div className="newsletter-inner">
          <div><span className="section-kicker"><Sparkles size={15} /> STORE NOTES</span><h2>Stay in the loop</h2>
            <p>Get news about new arrivals and special offers.</p></div>
          <form onSubmit={subscribe} className="newsletter-form">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input id="newsletter-email" type="email" required placeholder="Your email address" value={email}
              onChange={event => { setEmail(event.target.value); setMessage(''); }} />
            <Button type="submit" disabled={busy}>{busy ? 'Subscribing…' : 'Subscribe'}</Button>
            {message && <p role="status">{message}</p>}
          </form>
        </div>
      </section>
    </div>
  );
};
