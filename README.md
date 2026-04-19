# 🍷 Liquor Shop Management System

A complete production-ready POS and inventory management system built with React, Node.js, Express, and MongoDB.

## Features

- **Inventory Management** — Add/edit/delete products with categories, stock, barcode
- **POS Billing** — Cart-based billing with GST calculation, barcode scanner support
- **Role-Based Auth** — Admin (full access) and Staff (billing only) roles via JWT
- **Reports** — Daily sales, trends, top products, GST summary
- **Low Stock Alerts** — Visual alerts for products below threshold
- **PDF Invoices** — Professional bill PDF export with jsPDF
- **Barcode Scanner** — Webcam-based scanning via html5-qrcode
- **Dark UI** — Modern dark theme with Tailwind CSS + animations

---

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS        |
| Backend  | Node.js, Express 4                  |
| Database | MongoDB with Mongoose               |
| Auth     | JWT (jsonwebtoken + bcryptjs)       |
| Charts   | Recharts                            |
| PDF      | jsPDF + jspdf-autotable             |
| Scanner  | html5-qrcode                        |

---

## Setup Instructions

### Prerequisites
- Node.js >= 18
- MongoDB (local or MongoDB Atlas)

### 1. Clone / Navigate to the project
```bash
cd "Liquor Shop"
```

### 2. Install Backend Dependencies
```bash
cd server
npm install
```

### 3. Configure Environment
The `.env` file is already created. Edit if needed:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/liquorshop
JWT_SECRET=liquorshop_jwt_secret_key_2024_secure
```

### 4. Seed the Database (Demo Data)
```bash
cd server
node seed.js
```
This creates:
- **Admin**: `admin@shop.com` / `admin123`
- **Staff**: `staff@shop.com` / `staff123`
- 15 sample liquor products

### 5. Start the Backend
```bash
cd server
npm run dev
```
Server runs on http://localhost:4500

### 6. Install Frontend Dependencies
```bash
cd client
npm install
```

### 7. Start the Frontend
```bash
cd client
npm run dev
```
App runs on http://localhost:4200

---

## API Reference

### Auth
| Method | Endpoint              | Description        |
|--------|-----------------------|--------------------|
| POST   | /api/auth/login       | Login              |
| POST   | /api/auth/register    | Register user      |
| GET    | /api/auth/me          | Get current user   |

### Products
| Method | Endpoint                        | Access |
|--------|---------------------------------|--------|
| GET    | /api/products                   | All    |
| GET    | /api/products/search?q=         | All    |
| GET    | /api/products/barcode/:barcode  | All    |
| POST   | /api/products                   | Admin  |
| PUT    | /api/products/:id               | Admin  |
| DELETE | /api/products/:id               | Admin  |

### Billing
| Method | Endpoint      | Description          |
|--------|---------------|----------------------|
| POST   | /api/bill     | Create bill          |
| GET    | /api/bill     | Get all bills        |
| GET    | /api/bill/:id | Get single bill      |

### Reports
| Method | Endpoint                   | Description        |
|--------|----------------------------|--------------------|
| GET    | /api/reports/daily         | Daily report       |
| GET    | /api/reports/summary       | 7-day trend        |
| GET    | /api/reports/low-stock     | Low stock list     |

---

## Keyboard Shortcuts (POS)

| Key | Action           |
|-----|------------------|
| F2  | Focus search bar |
| F5  | Open scanner     |

---

## Project Structure

```
Liquor Shop/
├── client/                   # React frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   ├── context/          # React context (Auth, Cart)
│   │   ├── hooks/            # Custom hooks
│   │   └── utils/            # API client, PDF generator
│   └── package.json
└── server/                   # Node.js backend
    ├── config/               # DB connection
    ├── controllers/          # Route handlers
    ├── middleware/           # JWT auth middleware
    ├── models/               # Mongoose schemas
    ├── routes/               # Express routes
    ├── seed.js               # Demo data seeder
    └── index.js              # Entry point
```
