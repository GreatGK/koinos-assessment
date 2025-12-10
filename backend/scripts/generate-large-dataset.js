// Generate large dataset for testing virtualization and pagination
// Usage: node scripts/generate-large-dataset.js [count]

const fs = require('fs');
const path = require('path');

const count = parseInt(process.argv[2]) || 500;

const categories = [
  'Electronics',
  'Furniture',
  'Clothing',
  'Books',
  'Sports',
  'Home & Garden',
  'Toys',
  'Food & Beverage',
  'Health & Beauty',
  'Automotive',
  'Office Supplies',
  'Pet Supplies',
  'Music',
  'Movies',
  'Gaming'
];

const prefixes = [
  'Ultra', 'Premium', 'Professional', 'Deluxe', 'Advanced', 'Pro', 'Elite',
  'Standard', 'Basic', 'Essential', 'Classic', 'Modern', 'Vintage', 'Digital',
  'Smart', 'Wireless', 'Portable', 'Compact', 'Heavy-Duty', 'Lightweight'
];

const productTypes = [
  'Laptop', 'Monitor', 'Keyboard', 'Mouse', 'Headphones', 'Speaker', 'Camera',
  'Chair', 'Desk', 'Table', 'Lamp', 'Shelf', 'Cabinet', 'Sofa', 'Bed',
  'T-Shirt', 'Jeans', 'Jacket', 'Shoes', 'Hat', 'Bag', 'Watch', 'Sunglasses',
  'Novel', 'Textbook', 'Magazine', 'Comic', 'Journal', 'Notebook', 'Pen',
  'Ball', 'Racket', 'Bike', 'Weights', 'Mat', 'Bottle', 'Gloves', 'Helmet',
  'Blender', 'Mixer', 'Toaster', 'Vacuum', 'Fan', 'Heater', 'Clock', 'Mirror',
  'Action Figure', 'Board Game', 'Puzzle', 'Doll', 'Car', 'Robot', 'Drone',
  'Coffee', 'Tea', 'Snacks', 'Juice', 'Water', 'Protein Bar', 'Energy Drink',
  'Shampoo', 'Soap', 'Lotion', 'Perfume', 'Makeup', 'Toothpaste', 'Vitamins',
  'Tire', 'Oil', 'Battery', 'Toolkit', 'GPS', 'Dash Cam', 'Phone Mount',
  'Stapler', 'Paper', 'Binder', 'Calculator', 'Printer', 'Scanner', 'Folder',
  'Dog Food', 'Cat Food', 'Toy', 'Collar', 'Leash', 'Bed', 'Carrier', 'Bowl',
  'Guitar', 'Piano', 'Drums', 'Microphone', 'Amplifier', 'Speakers', 'Vinyl',
  'DVD', 'Blu-ray', 'Streaming Device', 'Projector', 'Screen', 'Sound System',
  'Console', 'Controller', 'Headset', 'Keyboard', 'Chair', 'Monitor', 'Game'
];

const suffixes = [
  'Pro', 'Plus', 'Max', 'Mini', 'XL', 'Lite', '2.0', '3000', 'X', 'Series',
  'Edition', 'Version', 'Model', 'Set', 'Kit', 'Bundle', 'Pack', 'Collection'
];

function generateItemName() {
  const usePrefix = Math.random() > 0.3;
  const useSuffix = Math.random() > 0.4;
  
  let name = '';
  if (usePrefix) {
    name += prefixes[Math.floor(Math.random() * prefixes.length)] + ' ';
  }
  name += productTypes[Math.floor(Math.random() * productTypes.length)];
  if (useSuffix) {
    name += ' ' + suffixes[Math.floor(Math.random() * suffixes.length)];
  }
  
  return name;
}

function generatePrice(min = 10, max = 5000) {
  const price = Math.random() * (max - min) + min;
  return Math.round(price * 100) / 100;
}

function generateItems(count) {
  const items = [];
  for (let i = 1; i <= count; i++) {
    items.push({
      id: i,
      name: generateItemName(),
      category: categories[Math.floor(Math.random() * categories.length)],
      price: generatePrice()
    });
  }
  return items;
}

console.log(`Generating ${count} items...`);
const items = generateItems(count);

const dataPath = path.join(__dirname, '../../data/items.json');
const backupPath = path.join(__dirname, '../../data/items.backup.json');

if (fs.existsSync(dataPath)) {
  console.log('Backing up existing items.json...');
  fs.copyFileSync(dataPath, backupPath);
}

fs.writeFileSync(dataPath, JSON.stringify(items, null, 2));

console.log(`Generated ${count} items`);
console.log(`File: ${dataPath}`);
console.log(`Backup: ${backupPath}`);
console.log(`Size: ${(fs.statSync(dataPath).size / 1024).toFixed(2)} KB`);
console.log('\nRestore original: node scripts/restore-original-data.js');
