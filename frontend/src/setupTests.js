// jest-dom adds custom jest matchers for asserting on DOM nodes.
import '@testing-library/jest-dom';

// Mock window.matchMedia for tests
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
class MockIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() { return null; }
  unobserve() { return null; }
  disconnect() { return null; }
}
window.IntersectionObserver = MockIntersectionObserver;

// Mock scrollTo
window.scrollTo = jest.fn();

// Suppress common test warnings
const originalError = console.error;
const originalWarn = console.warn;

console.error = (...args) => {
  if (typeof args[0] === 'string') {
    // Suppress act() warnings
    if (args[0].includes('Warning: An update to') && args[0].includes('was not wrapped in act')) {
      return;
    }
    // Suppress key prop warnings from mocked components
    if (args[0].includes('Warning: Each child in a list should have a unique "key" prop')) {
      return;
    }
    // Suppress ReactDOMTestUtils.act deprecation
    if (args[0].includes('ReactDOMTestUtils.act') && args[0].includes('deprecated')) {
      return;
    }
    // Suppress expected error logging from error handling tests
    if (args[0].includes('Error fetching items:') || args[0].includes('Error fetching item:')) {
      return;
    }
  }
  originalError.call(console, ...args);
};

console.warn = (...args) => {
  if (typeof args[0] === 'string') {
    // Suppress React Router v7 future flag warnings
    if (args[0].includes('React Router Future Flag Warning')) {
      return;
    }
  }
  originalWarn.call(console, ...args);
};

// Clean up after each test to prevent open handles
afterEach(() => {
  jest.clearAllTimers();
  
  jest.clearAllMocks();
});

// Ensure all timers are cleaned up after all tests
afterAll(() => {
  jest.useRealTimers();
});
