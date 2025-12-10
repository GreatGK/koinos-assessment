# Solution

## Quick Start

**Prerequisites:** Node.js 18.x

```bash
# Backend
cd backend
npm install
npm test        # 20 tests pass
npm start       # runs on :3001

# Frontend (new terminal)
cd frontend
npm install
npm test -- --watchAll=false   # 64 tests pass
npm start       # runs on :3000
```

Both servers need to be running. Frontend at `http://localhost:3000`, backend at `http://localhost:3001`.

---

## What I Changed

### Backend

**1. Async file I/O**

Replaced `fs.readFileSync` with `fs.promises` throughout `items.js`. Blocking reads kill concurrency - can't handle multiple requests while waiting on disk.

```javascript
// before
const raw = fs.readFileSync(DATA_PATH);

// after
const raw = await fs.readFile(DATA_PATH, 'utf-8');
```

**2. Stats caching**

Added in-memory cache for `/api/stats`. File watcher (`fs.watch`) clears cache when data changes. No point recalculating on every request when data rarely changes.

```javascript
let statsCache = null;

fs.watch(DATA_PATH, () => {
  statsCache = null;  // invalidate on change
});
```

Disabled watcher in tests (causes Jest to hang).

**3. Pagination + Search**

GET `/api/items` now supports:
- `page` - page number (default 1)
- `limit` - items per page (default 10, max 100)
- `q` - search term (matches name or category)

Response includes pagination metadata (`hasNext`, `hasPrev`, `totalPages`, etc).

**4. Tests**

20 tests covering:
- Pagination edge cases
- Search filtering
- Item CRUD
- Validation errors
- 404 handling

---

### Frontend

**1. Memory leak fix**

Original code didn't cancel fetch on unmount. Added `AbortController`:

```javascript
useEffect(() => {
  const controller = new AbortController();
  fetchItems(page, limit, search, controller.signal);
  return () => controller.abort();
}, [page, search]);
```

Same pattern in `ItemDetail.js`.

**2. Pagination**

Built pagination controls with:
- Prev/Next buttons
- Page numbers with ellipsis for large counts
- Disabled states when at boundaries

**3. Search**

Added debounced search input (300ms delay). Resets to page 1 on new search.

**4. Virtualization**

Integrated `react-window` for the item list. Only renders visible rows - handles thousands of items without DOM bloat.

**5. Loading/Error states**

- Skeleton loaders while fetching
- Error messages with retry button
- Empty state when no results

**6. Accessibility**

- Skip link
- ARIA labels on controls
- Keyboard navigation
- Screen reader announcements for dynamic content

**7. Tests**

64 component tests covering rendering, interactions, loading states, and the abort controller behavior.

---

## Trade-offs

| Decision | Why | Alternative |
|----------|-----|-------------|
| In-memory cache | Simple, fits single-instance setup | Redis (overkill here) |
| react-window | Small bundle, easy API | react-virtualized (heavier) |
| Context API | Built-in, sufficient for this scope | Redux (too much boilerplate) |
| File watcher | Real-time invalidation | TTL-based cache (could serve stale data) |

---

## If This Were Production

Would need:
- Real database instead of JSON file
- Auth/authorization
- Rate limiting
- Proper logging (Winston/Pino)
- Error tracking (Sentry)
- Docker + CI/CD
- Environment config

---

## Summary

All requirements done:
- [x] Async I/O (no more blocking reads)
- [x] Stats caching with file watch
- [x] Backend tests (20 passing)
- [x] Memory leak fixed
- [x] Pagination + search
- [x] Virtualized list
- [x] Loading states
- [x] Frontend tests (64 passing)

Total: 84 tests passing.
