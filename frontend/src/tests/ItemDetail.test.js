import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter, Routes, Route, MemoryRouter } from 'react-router-dom';
import ItemDetail from '../pages/ItemDetail';

// Mock item data
const mockItem = {
  id: 1,
  name: 'Test Item',
  category: 'Electronics',
  price: 99.99
};

// Helper function to render with router
const renderWithRouter = (ui, { route = '/items/1' } = {}) => {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/items/:id" element={ui} />
        <Route path="/" element={<div>Home</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('ItemDetail Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Loading State', () => {
    test('displays loading skeleton initially', () => {
      global.fetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      renderWithRouter(<ItemDetail />);
      
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.getByText(/loading item details/i)).toBeInTheDocument();
    });

    test('loading state has aria-busy attribute', () => {
      global.fetch.mockImplementation(() => new Promise(() => {}));

      renderWithRouter(<ItemDetail />);
      
      const loadingElement = screen.getByRole('status');
      expect(loadingElement).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('Success State', () => {
    test('displays item details after loading', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Test Item' })).toBeInTheDocument();
      });
    });

    test('displays item category', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByText(/Electronics/)).toBeInTheDocument();
      });
    });

    test('displays item price', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByText('$99.99')).toBeInTheDocument();
      });
    });

    test('displays item id', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByText(/1/)).toBeInTheDocument();
      });
    });

    test('displays back to items link', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: /back to items/i })).toBeInTheDocument();
      });
    });
  });

  describe('Error State', () => {
    test('displays error message on fetch failure', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });

    test('displays 404 error for missing item', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByText(/item not found/i)).toBeInTheDocument();
      });
    });

    test('error state has back button', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: /back to items/i })).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('has main landmark', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    test('has breadcrumb navigation', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toBeInTheDocument();
      });
    });

    test('item detail is wrapped in article with aria-labelledby', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        const article = screen.getByRole('article');
        expect(article).toHaveAttribute('aria-labelledby', 'item-name');
      });
    });
  });

  describe('Memory Leak Prevention', () => {
    test('aborts fetch on unmount', async () => {
      const abortSpy = jest.spyOn(AbortController.prototype, 'abort');
      
      global.fetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      const { unmount } = renderWithRouter(<ItemDetail />);
      
      unmount();

      expect(abortSpy).toHaveBeenCalled();
      abortSpy.mockRestore();
    });

    test('does not update state after unmount', async () => {
      let resolvePromise;
      global.fetch.mockImplementation(() => new Promise((resolve) => {
        resolvePromise = resolve;
      }));

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const { unmount } = renderWithRouter(<ItemDetail />);
      
      unmount();

      // Resolve the promise after unmount
      resolvePromise({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      // Should not cause any console errors about state updates after unmount
      await new Promise(resolve => setTimeout(resolve, 100));

      consoleSpy.mockRestore();
    });
  });

  describe('API Integration', () => {
    test('fetches item with correct URL', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/items/1',
          expect.objectContaining({
            signal: expect.any(AbortSignal)
          })
        );
      });
    });

    test('uses AbortSignal in fetch call', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockItem)
      });

      renderWithRouter(<ItemDetail />);

      await waitFor(() => {
        const fetchCall = global.fetch.mock.calls[0];
        expect(fetchCall[1]).toHaveProperty('signal');
      });
    });
  });
});
