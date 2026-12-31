import React, { useState, useMemo } from 'react';
import { useCatalog } from '../contexts/CatalogContext';
import { ComicCard } from '../components/ComicCard';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Search, Filter } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const ProductsPage = () => {
  const { comics } = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [params, setParams] = useSearchParams();
  const requestedPublisher = params.get('publisher');
  const filterPublisher = comics.some(c => c.publisher === requestedPublisher) ? requestedPublisher! : 'all';
  const setFilterPublisher = (publisher: string) => {
    const next = new URLSearchParams(params);
    if (publisher === 'all') next.delete('publisher');
    else next.set('publisher', publisher);
    setParams(next, { replace: true });
  };

  const publishers = useMemo(() => {
    const allPublishers = comics.map(comic => comic.publisher);
    return ['all', ...new Set(allPublishers)];
  }, [comics]);

  const filteredAndSortedComics = useMemo(() => {
    let filtered = comics.filter(comic => {
      const matchesSearch = comic.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           comic.author.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesPublisher = filterPublisher === 'all' || comic.publisher === filterPublisher;
      return matchesSearch && matchesPublisher;
    });

    // Sort comics
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return a.title.localeCompare(b.title);
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'author':
          return a.author.localeCompare(b.author);
        default:
          return 0;
      }
    });

    return filtered;
  }, [comics, searchTerm, sortBy, filterPublisher]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Comic Book Collection</h1>
          <p className="text-muted-foreground">Discover amazing stories from your favorite publishers</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters and Search */}
        <div className="bg-card rounded-lg shadow-sm border border-border p-6 mb-8">
          <div className="grid md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                aria-label="Search comics or authors"
                placeholder="Search comics or authors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Publisher Filter */}
            <Select value={filterPublisher} onValueChange={setFilterPublisher}>
              <SelectTrigger aria-label="Filter by publisher">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by publisher" />
              </SelectTrigger>
              <SelectContent>
                {publishers.map(publisher => (
                  <SelectItem key={publisher} value={publisher}>
                    {publisher === 'all' ? 'All Publishers' : publisher}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger aria-label="Sort comics">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="title">Title (A-Z)</SelectItem>
                <SelectItem value="price-low">Price (Low to High)</SelectItem>
                <SelectItem value="price-high">Price (High to Low)</SelectItem>
                <SelectItem value="author">Author (A-Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-muted-foreground">
            Showing {filteredAndSortedComics.length} of {comics.length} comics
          </p>
        </div>

        {/* Comics Grid */}
        {filteredAndSortedComics.length > 0 ? (
          <div className="comic-grid">
            {filteredAndSortedComics.map(comic => (
              <ComicCard key={comic.id} comic={comic} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-muted-foreground mb-4">
              <Search className="h-16 w-16 mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">No comics found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your search criteria or browse all comics.
            </p>
            <Button onClick={() => {
              setSearchTerm('');
              setFilterPublisher('all');
              setSortBy('title');
            }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
