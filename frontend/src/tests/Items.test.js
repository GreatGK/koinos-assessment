import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import Items from '../pages/Items';
import { DataProvider, useData } from '../state/DataContext';

// Mock react-window
jest.mock('react-window', () => ({
  FixedSizeList: ({ children, itemCount }) => {
    const items = [];
    for (let i = 0; i < itemCount; i++) {
      items.push(children({ index: i, style: {} }));
    }
    return <div data-testid="virtual-list">{items}</div>;
  }
}));

// Mock fetch
const mockItems = [
  { id: 1, name: 'Test Item 1', category: 'Electronics', price: 99.99 },
  { id: 2, name: 'Test Item 2', category: 'Books', price: 19.99 },
  { id: 3, name: 'Test Item 3', category: 'Clothing', price: 49.99 }
];

const mockFetchResponse = {
  data: mockItems,
  pagination: {
    page: 1,
    limit: 20,
    total: 3,
    totalPages: 1,
    hasNext: false,
    hasPrev: false
  }
};

// Helper function to render with providers
const renderWithProviders = (ui) => {
  return render(
    <BrowserRouter>
      <DataProvider>
        {ui}
      </DataProvider>
    </BrowserRouter>
  );
};

describe('Items Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Rendering', () => {
    test('renders items heading', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);
      
      expect(screen.getByRole('heading', { name: /items/i })).toBeInTheDocument();
    });

    test('renders search input', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);
      
      expect(screen.getByRole('searchbox')).toBeInTheDocument();
    });

    test('displays loading skeleton initially', () => {
      global.fetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      renderWithProviders(<Items />);
      
      expect(screen.getByRole('status', { name: /loading items/i })).toBeInTheDocument();
    });

    test('displays items after loading', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByText('Test Item 1')).toBeInTheDocument();
      });

      expect(screen.getByText('Test Item 2')).toBeInTheDocument();
      expect(screen.getByText('Test Item 3')).toBeInTheDocument();
    });

    test('displays empty state when no items', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          data: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrev: false }
        })
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByText(/no items found/i)).toBeInTheDocument();
      });
    });
  });

  describe('Search Functionality', () => {
    test('has accessible search input with label', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      const searchInput = screen.getByRole('searchbox');
      expect(searchInput).toHaveAttribute('aria-label', 'Search items by name or category');
    });

    test('search input accepts user input', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      const searchInput = screen.getByRole('searchbox');
      fireEvent.change(searchInput, { target: { value: 'test' } });

      expect(searchInput).toHaveValue('test');
    });

    test('debounces search input', async () => {
      jest.useFakeTimers();
      
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      // Wait for initial fetch
      await act(async () => {
        jest.advanceTimersByTime(0);
      });

      const searchInput = screen.getByRole('searchbox');
      
      // Type quickly
      fireEvent.change(searchInput, { target: { value: 't' } });
      fireEvent.change(searchInput, { target: { value: 'te' } });
      fireEvent.change(searchInput, { target: { value: 'tes' } });
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Initial call should be made
      const initialCallCount = global.fetch.mock.calls.length;

      // Advance past debounce
      await act(async () => {
        jest.advanceTimersByTime(350);
      });

      // Should have made another call after debounce
      expect(global.fetch.mock.calls.length).toBeGreaterThan(initialCallCount);

      jest.useRealTimers();
    });
  });

  describe('Pagination', () => {
    const paginatedResponse = {
      data: mockItems,
      pagination: {
        page: 1,
        limit: 20,
        total: 100,
        totalPages: 5,
        hasNext: true,
        hasPrev: false
      }
    };

    test('displays pagination when multiple pages exist', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(paginatedResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument();
      });
    });

    test('previous button is disabled on first page', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(paginatedResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        const prevButton = screen.getByRole('button', { name: /previous/i });
        expect(prevButton).toBeDisabled();
      });
    });

    test('next button is enabled when more pages exist', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(paginatedResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        const nextButton = screen.getByRole('button', { name: /next/i });
        expect(nextButton).not.toBeDisabled();
      });
    });

    test('clicking next button fetches next page', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(paginatedResponse)
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({
            ...paginatedResponse,
            pagination: { ...paginatedResponse.pagination, page: 2, hasPrev: true }
          })
        });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
      });

      const nextButton = screen.getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(2);
      });
    });

    test('does not show pagination for single page', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByText('Test Item 1')).toBeInTheDocument();
      });

      expect(screen.queryByRole('navigation', { name: /pagination/i })).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    test('displays error message on fetch failure', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });

    test('displays try again button on error', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('has main landmark with proper role', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    test('has search landmark', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      expect(screen.getByRole('search')).toBeInTheDocument();
    });

    test('displays live region for results info', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        const resultsInfo = screen.getByRole('status', { name: '' });
        expect(resultsInfo).toHaveAttribute('aria-live', 'polite');
      });
    });

    test('item links have descriptive aria-labels', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        const link = screen.getByRole('link', { name: /view details for test item 1/i });
        expect(link).toBeInTheDocument();
      });
    });
  });

  describe('Virtualization', () => {
    test('renders items through virtualized list', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      renderWithProviders(<Items />);

      await waitFor(() => {
        expect(screen.getByTestId('virtual-list')).toBeInTheDocument();
      });
    });
  });

  describe('Memory Leak Prevention', () => {
    test('aborts fetch on unmount', async () => {
      const abortSpy = jest.spyOn(AbortController.prototype, 'abort');
      
      global.fetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      const { unmount } = renderWithProviders(<Items />);
      
      unmount();

      expect(abortSpy).toHaveBeenCalled();
      abortSpy.mockRestore();
    });
  });
});
