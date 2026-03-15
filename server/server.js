const express = require('express');
const cors = require('cors');
const fs = require('fs');
const multer = require('multer');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Serve uploaded images
app.use('/uploads', express.static('uploads'));

// Configure multer for image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync('uploads')) {
      fs.mkdirSync('uploads');
    }
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

const DATA_FILE = 'products.json';

// Generate 100 products
const generateProducts = () => {
  const brands = ['Apple', 'Samsung', 'OnePlus', 'Xiaomi', 'Realme'];
  const products = [];
  
  for (let i = 1; i <= 100; i++) {
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const ram = ['4GB', '6GB', '8GB', '12GB'][Math.floor(Math.random() * 4)];
    const storage = ['64GB', '128GB', '256GB'][Math.floor(Math.random() * 3)];
    const price = Math.floor(Math.random() * 15000) + 5000;
    
    products.push({
      id: i,
      name: `${brand} ${ram}/${storage}`,
      brand: brand,
      image: `https://placehold.co/400x600?text=${brand}+${ram}`,
      price: price,
      originalPrice: Math.floor(price * 1.25),
      rating: parseFloat((Math.random() * (5 - 3.5) + 3.5).toFixed(1)),
      specs: { ram, storage, processor: 'Octa Core', battery: '5000mAh' },
      category: brand
    });
  }
  return products;
};

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(generateProducts()));
  console.log('🌱 Created 100 products!');
}

const readData = () => JSON.parse(fs.readFileSync(DATA_FILE));
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data));

// Routes
app.get('/api/products', (req, res) => {
  let products = readData();
  const { brand, search, sort } = req.query;

  if (brand && brand !== 'All') {
    products = products.filter(p => p.brand === brand);
  }
  
  if (search) {
    products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  }

  if (sort === 'lowToHigh') products.sort((a, b) => a.price - b.price);
  else if (sort === 'highToLow') products.sort((a, b) => b.price - a.price);

  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const products = readData();
  const product = products.find(p => p.id === parseInt(req.params.id));
  product ? res.json(product) : res.status(404).json({ message: 'Not found' });
});

// Product with image upload
app.post('/api/products', upload.single('image'), (req, res) => {
  const products = readData();
  
  const newProduct = {
    id: products.length + 1,
    name: req.body.name,
    brand: req.body.brand,
    price: parseInt(req.body.price),
    originalPrice: parseInt(req.body.originalPrice),
    rating: 4.0,
    specs: {
      ram: req.body.ram,
      storage: req.body.storage,
      processor: 'Octa Core',
      battery: '5000mAh'
    },
    category: req.body.brand
  };

  // Use uploaded image or URL
  if (req.file) {
    newProduct.image = `http://localhost:5000/uploads/${req.file.filename}`;
  } else if (req.body.image) {
    newProduct.image = req.body.image;
  } else {
    newProduct.image = `https://placehold.co/400x600?text=${req.body.brand}`;
  }

  products.push(newProduct);
  writeData(products);
  res.json(newProduct);
});

app.delete('/api/products/:id', (req, res) => {
  let products = readData();
  products = products.filter(p => p.id !== parseInt(req.params.id));
  writeData(products);
  res.json({ message: 'Deleted' });
});

app.listen(5000, () => {
  console.log('🚀 Server running on http://localhost:5000');
});