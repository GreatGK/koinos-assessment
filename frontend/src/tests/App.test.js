import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from '../pages/App';

// Mock react-window
jest.mock('react-window', () => ({
  FixedSizeList: ({ children, itemCount }) => {
    const items = [];
    for (let i = 0; i < Math.min(itemCount, 10); i++) {
      items.push(children({ index: i, style: {} }));
    }
    return <div data-testid="virtual-list">{items}</div>;
  }
}));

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

describe('App Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Rendering', () => {
    test('renders without crashing', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(screen.getByRole('banner')).toBeInTheDocument();
    });

    test('renders header with navigation', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    });

    test('renders home link in navigation', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(screen.getByRole('link', { name: /go to items list/i })).toBeInTheDocument();
    });
  });

  describe('Routing', () => {
    test('renders Items page at root route', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /items/i })).toBeInTheDocument();
      });
    });

    test('renders ItemDetail page at /items/:id route', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ id: 1, name: 'Test Item', category: 'Electronics', price: 99.99 })
      });

      render(
        <MemoryRouter initialEntries={['/items/1']}>
          <App />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Test Item' })).toBeInTheDocument();
      });
    });

    test('navigates from Items to ItemDetail', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockFetchResponse)
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockItems[0])
        });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Test Item 1')).toBeInTheDocument();
      });

      const itemLink = screen.getByRole('link', { name: /view details for test item 1/i });
      fireEvent.click(itemLink);

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Test Item 1' })).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('has skip link for keyboard navigation', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(screen.getByText(/skip to main content/i)).toBeInTheDocument();
    });

    test('skip link targets main content', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      const skipLink = screen.getByText(/skip to main content/i);
      expect(skipLink).toHaveAttribute('href', '#main-content');
    });

    test('main content area has correct id', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      const { container } = render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(container.querySelector('#main-content')).toBeInTheDocument();
    });

    test('header has banner role', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      expect(screen.getByRole('banner')).toBeInTheDocument();
    });

    test('navigation has proper aria-label', () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      const nav = screen.getByRole('navigation', { name: /main navigation/i });
      expect(nav).toHaveAttribute('aria-label', 'Main navigation');
    });
  });

  describe('DataProvider Integration', () => {
    test('wraps children in DataProvider context', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockFetchResponse)
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Items component should be able to fetch data via context
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled();
      });
    });
  });
});
