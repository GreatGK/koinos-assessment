const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cors = require('cors');

const itemsRouter = require('./routes/items');
const statsRouter = require('./routes/stats');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/items', itemsRouter);
app.use('/api/stats', statsRouter);

// Error handling
app.use('*', notFound);
app.use(errorHandler);

// Start server (skip in tests)
if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
  });
}

// Export for testing with supertest
module.exports = app;