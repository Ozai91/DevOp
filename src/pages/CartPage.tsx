import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useCatalog } from '../contexts/CatalogContext';
import { calculateTotals, money } from '../data/pricing.mjs';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from 'lucide-react';

export const CartPage = () => {
  const { state, updateQuantity, removeFromCart, clearCart } = useCart();
  const { loading, error, refresh } = useCatalog();
  const unavailable = state.items.some(item => item.quantity > (item.stock ?? 0));
  const totals = calculateTotals(Math.round(state.total * 100));

  const handleQuantityChange = (id: number, newQuantity: number) => {
    if (newQuantity === 0) {
      removeFromCart(id);
    } else {
      updateQuantity(id, newQuantity);
    }
  };

  if (state.items.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag className="h-24 w-24 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-bold text-foreground mb-4">Your cart is empty</h1>
          <p className="text-muted-foreground mb-8">
            Looks like you haven't added any comics to your cart yet.
          </p>
          <Button asChild size="lg"><Link to="/products">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Browse Comics
            </Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Shopping Cart</h1>
              <p className="text-muted-foreground mt-1">
                {state.items.reduce((sum, item) => sum + item.quantity, 0)} items in your cart
              </p>
            </div>
            <Button asChild variant="outline"><Link to="/products">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Continue Shopping
              </Link></Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {state.items.map(item => (
              <Card key={item.id}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Link to={`/comic/${item.id}`}>
                      <ImageWithFallback 
                        src={item.image} 
                        alt={item.title}
                        className="w-24 h-32 object-cover rounded-lg"
                      />
                    </Link>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <Link 
                            to={`/comic/${item.id}`}
                            className="text-lg font-semibold text-foreground hover:text-blue-600"
                          >
                            {item.title}
                          </Link>
                          <p className="text-muted-foreground">{item.author} • {item.issue}</p>
                          <Badge variant="secondary" className="mt-1">
                            {item.publisher}
                          </Badge>
                          {item.quantity > (item.stock ?? 0) && <p className="stock-warning">Only {item.stock ?? 0} available</p>}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            aria-label={`Decrease quantity of ${item.title}`}
                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-12 text-center font-medium">{item.quantity}</span>
                          <Button 
                            variant="outline" 
                            size="sm"
                            disabled={item.quantity >= Math.min(99, item.stock ?? 0)}
                            aria-label={`Increase quantity of ${item.title}`}
                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            ${item.price} each
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            <div className="flex justify-between items-center pt-4">
              <Button 
                variant="outline" 
                onClick={clearCart}
                className="text-red-600 hover:text-red-800"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Cart
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${state.total.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span>Shipping:</span>
                  <span className="text-green-600">
                    {totals.shipping === 0 ? 'Free' : money(totals.shipping)}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>{money(totals.tax)}</span>
                </div>
                
                <hr />
                
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span className="text-green-600">
                    {money(totals.total)}
                  </span>
                </div>
                
                {totals.subtotal < 5000 && (
                  <p className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                    Add {money(5000 - totals.subtotal)} more for free shipping!
                  </p>
                )}
                
                {unavailable && <p className="stock-warning">Update unavailable quantities before checkout. <button className="underline" onClick={() => void refresh()}>Refresh stock</button></p>}
                {unavailable || loading || error
                  ? <Button disabled className="w-full" size="lg">Proceed to Checkout</Button>
                  : <Button asChild className="w-full" size="lg"><Link to="/checkout">Proceed to Checkout</Link></Button>}
                
                <div className="text-center text-sm text-muted-foreground">
                  <p>Orders are processed manually</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
