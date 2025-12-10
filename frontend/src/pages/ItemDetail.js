import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Fetch with AbortController to prevent memory leaks
  useEffect(() => {
    const abortController = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`http://localhost:3001/api/items/${id}`, {
      signal: abortController.signal
    })
      .then(res => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'Item not found' : 'Failed to fetch item');
        }
        return res.json();
      })
      .then(data => {
        if (!abortController.signal.aborted) {
          setItem(data);
        }
      })
      .catch(err => {
        if (err.name !== 'AbortError' && !abortController.signal.aborted) {
          setError(err.message);
          console.error('Error fetching item:', err);
        }
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setLoading(false);
        }
      });

    return () => abortController.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="container" style={{ padding: 16 }} role="main">
        <div className="loading-skeleton" role="status" aria-live="polite" aria-busy="true">
          <div className="skeleton-item">
            <div className="skeleton-line"></div>
          </div>
          <span className="sr-only">Loading item details, please wait...</span>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="container" style={{ padding: 16 }} role="main">
        <div className="error-message" role="alert" aria-live="assertive">
          <h2 id="error-title">Error</h2>
          <p aria-describedby="error-title">{error}</p>
          <Link to="/" aria-label="Go back to items list">
            <button>Back to Items</button>
          </Link>
        </div>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="container" style={{ padding: 16 }} role="main">
        <div className="empty-state" role="status" aria-live="polite">
          <p>Item not found</p>
          <Link to="/" aria-label="Go back to items list">
            <button>Back to Items</button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container" style={{ padding: 16 }} role="main">
      <nav aria-label="Breadcrumb">
        <Link 
          to="/" 
          style={{ display: 'inline-block', marginBottom: 16, color: '#007bff' }}
          aria-label="Go back to items list"
        >
          <span aria-hidden="true">←</span> Back to Items
        </Link>
      </nav>
      <article className="item-detail" aria-labelledby="item-name">
        <h1 id="item-name">{item.name}</h1>
        <dl>
          <dt className="sr-only">Category</dt>
          <dd>
            <strong aria-hidden="true">Category:</strong>
            <span aria-label={`Category: ${item.category}`}> {item.category}</span>
          </dd>
          
          <dt className="sr-only">Price</dt>
          <dd>
            <strong aria-hidden="true">Price:</strong>
            <span 
              style={{ color: '#28a745', fontSize: '24px', fontWeight: 'bold' }}
              aria-label={`Price: $${item.price}`}
            >
              ${item.price}
            </span>
          </dd>
          
          <dt className="sr-only">Product ID</dt>
          <dd>
            <strong aria-hidden="true">ID:</strong>
            <span aria-label={`Product ID: ${item.id}`}> {item.id}</span>
          </dd>
        </dl>
      </article>
    </main>
  );
}

export default ItemDetail;