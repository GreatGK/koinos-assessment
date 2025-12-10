import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import { FixedSizeList as List } from 'react-window';

// Debounce hook for search input
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

// Loading placeholder
function SkeletonItem() {
  return (
    <div className="skeleton-item" role="status" aria-label="Loading item" aria-busy="true">
      <div className="skeleton-line"></div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}

function Items() {
  const { items, loading, error, pagination, fetchItems } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Fetch with AbortController to prevent memory leaks
  useEffect(() => {
    const abortController = new AbortController();
    fetchItems(currentPage, 20, debouncedSearch, abortController.signal);
    return () => abortController.abort();
  }, [fetchItems, currentPage, debouncedSearch]);

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const handlePrevPage = useCallback(() => {
    if (pagination.hasPrev) {
      setCurrentPage(prev => prev - 1);
    }
  }, [pagination.hasPrev]);

  const handleNextPage = useCallback(() => {
    if (pagination.hasNext) {
      setCurrentPage(prev => prev + 1);
    }
  }, [pagination.hasNext]);
  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  // Virtualized row renderer
  const Row = useCallback(({ index, style }) => {
    const item = items[index];
    return (
      <div style={style} className="item-row" role="listitem">
        <Link 
          to={`/items/${item.id}`} 
          className="item-link"
          aria-label={`View details for ${item.name}, ${item.category}, $${item.price}`}
        >
          <div className="item-content">
            <span className="item-name" aria-label={`Product name: ${item.name}`}>
              {item.name}
            </span>
            <span className="item-category" aria-label={`Category: ${item.category}`}>
              {item.category}
            </span>
            <span className="item-price" aria-label={`Price: $${item.price}`}>
              ${item.price}
            </span>
          </div>
        </Link>
      </div>
    );
  }, [items]);

  // Generate page numbers with ellipsis for large page counts
  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxPages = pagination.totalPages;
    const current = currentPage;
    
    if (maxPages <= 7) {
      for (let i = 1; i <= maxPages; i++) {
        pages.push(i);
      }
    } else {
      if (current <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', maxPages);
      } else if (current >= maxPages - 3) {
        pages.push(1, '...', maxPages - 4, maxPages - 3, maxPages - 2, maxPages - 1, maxPages);
      } else {
        pages.push(1, '...', current - 1, current, current + 1, '...', maxPages);
      }
    }
    
    return pages;
  }, [pagination.totalPages, currentPage]);

  if (error) {
    return (
      <div className="container" style={{ padding: 16 }}>
        <div className="error-message" role="alert">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => fetchItems(currentPage, 20, debouncedSearch)}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="container" style={{ padding: 16 }} role="main">
      <h1 id="page-title" tabIndex="-1">Items</h1>
      
      <div className="search-container" style={{ marginBottom: 16 }} role="search">
        <label htmlFor="search-input" className="sr-only">
          Search items by name or category
        </label>
        <input
          id="search-input"
          type="search"
          placeholder="Search items by name or category..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="search-input"
          aria-label="Search items by name or category"
          aria-describedby="search-help"
          autoComplete="off"
          style={{
            width: '100%',
            padding: '10px',
            fontSize: '16px',
            border: '1px solid #ddd',
            borderRadius: '4px'
          }}
        />
        <span id="search-help" className="sr-only">
          Type to filter items. Results update automatically as you type.
        </span>
      </div>

      <div 
        className="results-info" 
        style={{ marginBottom: 16 }}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <p>
          Showing {items.length > 0 ? ((currentPage - 1) * pagination.limit + 1) : 0} - {Math.min(currentPage * pagination.limit, pagination.total)} of {pagination.total} items
          {searchQuery && ` for "${searchQuery}"`}
        </p>
      </div>

      {loading ? (
        <div className="loading-skeleton" role="status" aria-label="Loading items" aria-busy="true">
          {[...Array(5)].map((_, i) => (
            <SkeletonItem key={i} />
          ))}
          <span className="sr-only">Loading items, please wait...</span>
        </div>
      ) : items.length === 0 ? (
        <div 
          className="empty-state" 
          style={{ textAlign: 'center', padding: 32 }}
          role="status"
          aria-live="polite"
        >
          <p>No items found{searchQuery && ` for "${searchQuery}"`}</p>
          {searchQuery && (
            <p className="sr-only">
              Try adjusting your search terms or clearing the search box to see all items.
            </p>
          )}
        </div>
      ) : (
        <>
          <List
            height={600}
            itemCount={items.length}
            itemSize={80}
            width="100%"
            className="items-list"
            role="list"
            aria-label={`List of ${items.length} items`}
          >
            {Row}
          </List>

          {pagination.totalPages > 1 && (
            <nav 
              className="pagination" 
              style={{ marginTop: 20, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}
              role="navigation"
              aria-label="Pagination navigation"
            >
              <button
                onClick={handlePrevPage}
                disabled={!pagination.hasPrev || loading}
                aria-label={`Go to previous page, page ${currentPage - 1}`}
                aria-disabled={!pagination.hasPrev || loading}
                style={{
                  padding: '8px 12px',
                  cursor: pagination.hasPrev ? 'pointer' : 'not-allowed',
                  opacity: pagination.hasPrev ? 1 : 0.5
                }}
              >
                <span aria-hidden="true">‹</span> Previous
              </button>

              <div className="page-numbers" style={{ display: 'flex', gap: 4 }} role="group" aria-label="Page numbers">
                {pageNumbers.map((page, idx) => (
                  typeof page === 'number' ? (
                    <button
                      key={idx}
                      onClick={() => handlePageChange(page)}
                      disabled={loading}
                      aria-label={`${currentPage === page ? 'Current page, ' : ''}Go to page ${page}`}
                      aria-current={currentPage === page ? 'page' : undefined}
                      aria-disabled={loading}
                      tabIndex={currentPage === page ? -1 : 0}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        backgroundColor: currentPage === page ? '#007bff' : '#fff',
                        color: currentPage === page ? '#fff' : '#000',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontWeight: currentPage === page ? 'bold' : 'normal'
                      }}
                    >
                      {page}
                    </button>
                  ) : (
                    <span key={idx} style={{ padding: '8px 4px' }} aria-hidden="true">...</span>
                  )
                ))}
              </div>

              <button
                onClick={handleNextPage}
                disabled={!pagination.hasNext || loading}
                aria-label={`Go to next page, page ${currentPage + 1}`}
                aria-disabled={!pagination.hasNext || loading}
                style={{
                  padding: '8px 12px',
                  cursor: pagination.hasNext ? 'pointer' : 'not-allowed',
                  opacity: pagination.hasNext ? 1 : 0.5
                }}
              >
                Next <span aria-hidden="true">›</span>
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}

export default Items;