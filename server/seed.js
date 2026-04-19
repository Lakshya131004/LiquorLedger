/**
 * Seed script - creates demo users and sample products
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');

const users = [
  { name: 'Admin User', email: 'admin@shop.com', password: 'admin123', role: 'admin' },
  { name: 'Staff User', email: 'staff@shop.com', password: 'staff123', role: 'staff' },
];

const products = [
  { name: 'Royal Stag', category: 'Whisky', brand: "Seagram's", mrp: 740, costPrice: 580, stock: 48, volume: '750ml', barcode: '8901234001001', lowStockThreshold: 10 },
  { name: 'Officer\'s Choice', category: 'Whisky', brand: 'Allied Blenders', mrp: 620, costPrice: 480, stock: 60, volume: '750ml', barcode: '8901234001002', lowStockThreshold: 10 },
  { name: 'Blenders Pride', category: 'Whisky', brand: "Seagram's", mrp: 1280, costPrice: 980, stock: 30, volume: '750ml', barcode: '8901234001003', lowStockThreshold: 5 },
  { name: 'McDowell\'s No.1', category: 'Whisky', brand: 'USL', mrp: 580, costPrice: 440, stock: 75, volume: '750ml', barcode: '8901234001004', lowStockThreshold: 15 },
  { name: 'Johnnie Walker Red', category: 'Scotch', brand: 'Diageo', mrp: 2800, costPrice: 2100, stock: 12, volume: '750ml', barcode: '8901234001005', lowStockThreshold: 5 },
  { name: 'Chivas Regal 12', category: 'Scotch', brand: 'Pernod Ricard', mrp: 4200, costPrice: 3200, stock: 8, volume: '750ml', barcode: '8901234001006', lowStockThreshold: 5 },
  { name: 'Kingfisher Strong', category: 'Beer', brand: 'UB Group', mrp: 120, costPrice: 80, stock: 120, volume: '650ml', barcode: '8901234001007', lowStockThreshold: 24 },
  { name: 'Tuborg Green', category: 'Beer', brand: 'Carlsberg', mrp: 115, costPrice: 75, stock: 96, volume: '650ml', barcode: '8901234001008', lowStockThreshold: 24 },
  { name: 'Bacardi White', category: 'Rum', brand: 'Bacardi', mrp: 840, costPrice: 640, stock: 25, volume: '750ml', barcode: '8901234001009', lowStockThreshold: 8 },
  { name: 'Old Monk', category: 'Rum', brand: 'Mohan Meakin', mrp: 560, costPrice: 410, stock: 40, volume: '750ml', barcode: '8901234001010', lowStockThreshold: 10 },
  { name: 'Smirnoff Vodka', category: 'Vodka', brand: 'Diageo', mrp: 780, costPrice: 590, stock: 35, volume: '750ml', barcode: '8901234001011', lowStockThreshold: 8 },
  { name: 'Magic Moments', category: 'Vodka', brand: 'Radico Khaitan', mrp: 620, costPrice: 460, stock: 45, volume: '750ml', barcode: '8901234001012', lowStockThreshold: 10 },
  { name: 'Sula Shiraz', category: 'Wine', brand: 'Sula Vineyards', mrp: 680, costPrice: 500, stock: 20, volume: '750ml', barcode: '8901234001013', lowStockThreshold: 5 },
  { name: 'Tanqueray Gin', category: 'Gin', brand: 'Diageo', mrp: 2400, costPrice: 1800, stock: 7, volume: '750ml', barcode: '8901234001014', lowStockThreshold: 3 },
  { name: 'Courvoisier VSOP', category: 'Brandy', brand: 'Beam Suntory', mrp: 3200, costPrice: 2400, stock: 5, volume: '750ml', barcode: '8901234001015', lowStockThreshold: 3 },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('Cleared existing data');

    // Create users (password hashing handled by model hook)
    for (const u of users) {
      await User.create(u);
    }
    console.log(`Created ${users.length} users`);

    // Create products
    await Product.insertMany(products);
    console.log(`Created ${products.length} products`);

    console.log('\n✅ Seed complete!');
    console.log('Admin login: admin@shop.com / admin123');
    console.log('Staff login: staff@shop.com / staff123');
  } catch (err) {
    console.error('Seed failed:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
