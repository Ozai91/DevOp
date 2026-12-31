import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import React from "react";
import { useParams, Link } from "react-router-dom";
import { useCatalog } from "../contexts/CatalogContext";
import { useCart } from "../contexts/CartContext";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import {
  ArrowLeft,
  ShoppingCart,
  Truck,
  Shield,
} from "lucide-react";

export const ComicDetailPage = () => {
  const { comics } = useCatalog();
  const { id } = useParams<{ id: string }>();
  const { addToCart, state } = useCart();
  const { loading, error } = useCatalog();

  const comic = comics.find(
    (c) => c.id === parseInt(id || "0"),
  );

  if (!comic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">
            Comic Not Found
          </h1>
          <Button asChild><Link to="/products">Back to Comics</Link></Button>
        </div>
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart(comic);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Link
          to="/products"
          className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-8"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Comics
        </Link>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Comic Image */}
          <div className="space-y-4">
            <div className="relative">
              <img
                src={comic.image}
                alt={comic.title}
                className="w-full h-auto rounded-lg shadow-lg max-w-md mx-auto"
              />
            </div>
          </div>

          {/* Comic Details */}
          <div className="space-y-6">
            <div>
              <Badge className="mb-3 bg-blue-600 hover:bg-blue-700">
                {comic.publisher}
              </Badge>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {comic.title}
              </h1>
              <p className="text-lg text-muted-foreground mb-4">
                {comic.author} • {comic.issue}
              </p>

              <div className="text-3xl font-bold text-green-600 mb-6">
                ${comic.price}
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="font-semibold mb-3">
                Description
              </h3>
              <p className="text-foreground leading-relaxed">
                {comic.description}
              </p>
            </div>

            {/* Add to Cart */}
            <div className="space-y-4">
              <Button
                onClick={handleAddToCart}
                disabled={loading || !!error || !comic.stock || (state.items.find(item => item.id === comic.id)?.quantity ?? 0) >= Math.min(99, comic.stock ?? 0)}
                size="lg"
                className="w-full"
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {!comic.stock ? 'Out of stock' : `Add to Cart - $${comic.price.toFixed(2)}`}
              </Button>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Truck className="h-4 w-4 mr-2" />
                  Free shipping over $50
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Shield className="h-4 w-4 mr-2" />
                  Mint condition guaranteed
                </div>
              </div>
            </div>

            {/* Product Details */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">
                  Product Details
                </h3>
                <dl className="space-y-2">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">
                      Publisher:
                    </dt>
                    <dd className="font-medium">
                      {comic.publisher}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Author:</dt>
                    <dd className="font-medium">
                      {comic.author}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Issue:</dt>
                    <dd className="font-medium">
                      {comic.issue}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">
                      Condition:
                    </dt>
                    <dd className="font-medium">Mint</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Format:</dt>
                    <dd className="font-medium">
                      Physical Comic
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Related Comics */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-8">
            You Might Also Like
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {comics
              .filter(
                (c) =>
                  c.id !== comic.id &&
                  c.publisher === comic.publisher,
              )
              .slice(0, 4)
              .map((relatedComic) => (
                <Link
                  key={relatedComic.id}
                  to={`/comic/${relatedComic.id}`}
                >
                  <Card className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-0">
                      <img
                        src={relatedComic.image}
                        alt={relatedComic.title}
                        className="w-full h-48 object-cover rounded-t-lg"
                      />
                      <div className="p-4">
                        <h3 className="font-semibold mb-1">
                          {relatedComic.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {relatedComic.author}
                        </p>
                        <p className="font-bold text-green-600">
                          ${relatedComic.price}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
