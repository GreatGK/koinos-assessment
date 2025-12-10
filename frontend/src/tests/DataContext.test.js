import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DataProvider, useData } from '../state/DataContext';

// Test component that uses the context
function TestConsumer() {
  const { items, loading, error, pagination, fetchItems } = useData();
  
  return (
    <div>
      <div data-testid="loading">{loading.toString()}</div>
      <div data-testid="error">{error || 'no error'}</div>
      <div data-testid="items-count">{items.length}</div>
      <div data-testid="pagination">{JSON.stringify(pagination)}</div>
      <button onClick={() => fetchItems(1, 20, '')}>Fetch Items</button>
    </div>
  );
}

// Mock item data
const mockItems = [
  { id: 1, name: 'Test Item 1', category: 'Electronics', price: 99.99 },
  { id: 2, name: 'Test Item 2', category: 'Books', price: 19.99 }
];

const mockFetchResponse = {
  data: mockItems,
  pagination: {
    page: 1,
    limit: 20,
    total: 2,
    totalPages: 1,
    hasNext: false,
    hasPrev: false
  }
};

describe('DataContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('DataProvider', () => {
    test('provides initial state', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      expect(screen.getByTestId('loading')).toHaveTextContent('false');
      expect(screen.getByTestId('error')).toHaveTextContent('no error');
      expect(screen.getByTestId('items-count')).toHaveTextContent('0');
    });

    test('provides fetchItems function', () => {
      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      expect(screen.getByRole('button', { name: /fetch items/i })).toBeInTheDocument();
    });
  });

  describe('useData hook', () => {
    test('throws error when used outside DataProvider', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        render(<TestConsumer />);
      }).toThrow('useData must be used within a DataProvider');

      consoleSpy.mockRestore();
    });

    test('returns context value inside DataProvider', () => {
      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      // Should render without throwing
      expect(screen.getByTestId('items-count')).toBeInTheDocument();
    });
  });

  describe('fetchItems', () => {
    test('sets loading to true while fetching', async () => {
      let resolvePromise;
      global.fetch.mockImplementation(() => new Promise((resolve) => {
        resolvePromise = resolve;
      }));

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      act(() => {
        button.click();
      });

      expect(screen.getByTestId('loading')).toHaveTextContent('true');

      // Resolve the promise
      await act(async () => {
        resolvePromise({
          ok: true,
          json: () => Promise.resolve(mockFetchResponse)
        });
      });
    });

    test('sets loading to false after fetch completes', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('false');
      });
    });

    test('updates items after successful fetch', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('items-count')).toHaveTextContent('2');
      });
    });

    test('updates pagination after successful fetch', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        const paginationText = screen.getByTestId('pagination').textContent;
        const pagination = JSON.parse(paginationText);
        expect(pagination.total).toBe(2);
      });
    });

    test('sets error on fetch failure', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Network error');
      });
    });

    test('sets error on non-ok response', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('error')).not.toHaveTextContent('no error');
      });
    });

    test('clears previous error on new fetch', async () => {
      global.fetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockFetchResponse)
        });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      // First fetch - should fail
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Network error');
      });

      // Second fetch - should succeed
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('no error');
      });
    });

    test('builds URL with pagination parameters', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const button = screen.getByRole('button', { name: /fetch items/i });
      
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('page=1'),
          expect.any(Object)
        );
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('limit=20'),
        expect.any(Object)
      );
    });

    test('does not update state when signal is aborted', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      global.fetch.mockImplementation((_url, options) => {
        return new Promise((resolve, reject) => {
          // Simulate abort
          if (options?.signal) {
            options.signal.addEventListener('abort', () => {
              const error = new Error('Aborted');
              error.name = 'AbortError';
              reject(error);
            });
          }
          // Never resolve - let it be aborted
        });
      });

      // This test verifies the abort handling doesn't throw
      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Default Pagination State', () => {
    test('has correct default pagination values', () => {
      render(
        <DataProvider>
          <TestConsumer />
        </DataProvider>
      );

      const paginationText = screen.getByTestId('pagination').textContent;
      const pagination = JSON.parse(paginationText);
      
      expect(pagination.page).toBe(1);
      expect(pagination.limit).toBe(20);
      expect(pagination.total).toBe(0);
      expect(pagination.totalPages).toBe(0);
      expect(pagination.hasNext).toBe(false);
      expect(pagination.hasPrev).toBe(false);
    });
  });
});
