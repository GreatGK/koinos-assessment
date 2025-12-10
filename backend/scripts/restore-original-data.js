// Restore original items.json from backup
// Usage: node scripts/restore-original-data.js

const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '../../data/items.json');
const backupPath = path.join(__dirname, '../../data/items.backup.json');

if (!fs.existsSync(backupPath)) {
  console.error('No backup found at:', backupPath);
  console.log('Creating default dataset...');
  
  const originalData = [
    { "id": 1, "name": "Laptop Pro", "category": "Electronics", "price": 2499 },
    { "id": 2, "name": "Noise Cancelling Headphones", "category": "Electronics", "price": 399 },
    { "id": 3, "name": "Ultra-Wide Monitor", "category": "Electronics", "price": 999 },
    { "id": 4, "name": "Ergonomic Chair", "category": "Furniture", "price": 799 },
    { "id": 5, "name": "Standing Desk", "category": "Furniture", "price": 1199 }
  ];
  
  fs.writeFileSync(dataPath, JSON.stringify(originalData, null, 2));
  console.log('Done!');
  process.exit(0);
}

console.log('Restoring from backup...');
fs.copyFileSync(backupPath, dataPath);

const items = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
console.log(`Restored ${items.length} items`);
