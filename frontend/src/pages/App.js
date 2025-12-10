import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Items from './Items';
import ItemDetail from './ItemDetail';
import { DataProvider } from '../state/DataContext';

function App() {
  return (
    <DataProvider>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      
      <header role="banner">
        <nav 
          role="navigation" 
          aria-label="Main navigation"
          style={{padding: 16, borderBottom: '1px solid #ddd', backgroundColor: '#fff'}}
        >
          <Link to="/" aria-label="Go to items list homepage">
            <strong>Items</strong>
          </Link>
        </nav>
      </header>
      
      <div id="main-content">
        <Routes>
          <Route path="/" element={<Items />} />
          <Route path="/items/:id" element={<ItemDetail />} />
        </Routes>
      </div>
    </DataProvider>
  );
}

export default App;