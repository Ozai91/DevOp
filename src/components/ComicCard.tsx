import { ImageWithFallback } from './figma/ImageWithFallback';
import React from 'react';
import { Link } from 'react-router-dom';
import { type Comic, useCart } from '../contexts/CartContext';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter } from './ui/card';
import { Badge } from './ui/badge';
import { ShoppingCart } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';

interface ComicCardProps {
  comic: Comic;
}

export const ComicCard: React.FC<ComicCardProps> = ({ comic }) => {
  const { addToCart, state } = useCart();
  const { loading, error } = useCatalog();
  const inCart = state.items.find(item => item.id === comic.id)?.quantity ?? 0;
  const available = Math.max(0, (comic.stock ?? 0) - inCart);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCart(comic);
  };

  return (
    <Card className="comic-card group hover:shadow-lg transition-shadow duration-200">
      <Link to={`/comic/${comic.id}`}>
        <CardContent className="p-0">
          <div className="relative overflow-hidden rounded-t-lg">
            <ImageWithFallback 
              src={comic.image} loading="lazy" 
              alt={comic.title}
              className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-200"
            />
            <Badge className="absolute top-2 right-2 bg-blue-600 hover:bg-blue-700">
              {comic.publisher}
            </Badge>
          </div>
          <div className="p-4">
            <h3 className="font-semibold mb-1 group-hover:text-blue-600 transition-colors">
              {comic.title}
            </h3>
            <p className="text-sm text-muted-foreground mb-1">
              {comic.author} • {comic.issue}
            </p>
            <p className="text-lg font-bold text-green-600">
              ${comic.price.toFixed(2)}
            </p>
            <p className="stock-label">{loading ? 'Loading availability…' : comic.stock ? `${comic.stock} in stock` : 'Out of stock'}</p>
          </div>
        </CardContent>
      </Link>
      <CardFooter className="pt-0">
        <Button 
          onClick={handleAddToCart}
          disabled={loading || !!error || available === 0 || inCart >= 99}
          className="w-full"
          variant="outline"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          {comic.stock === 0 ? 'Out of stock' : 'Add to Cart'}
        </Button>
      </CardFooter>
    </Card>
  );
};
