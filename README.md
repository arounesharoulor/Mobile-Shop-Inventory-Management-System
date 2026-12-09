# Mobile Shop ERP – Billing, Used Mobile Purchase, Repair & Inventory Management System

Full-stack Mobile Shop Management System built with **React Native (Expo, JavaScript `.jsx`, NativeWind / Tailwind CSS, React Navigation)**, **Node.js + Express.js**, and **MongoDB + Mongoose**.

## Project Structure

- `backend/` — Express REST API, 17 Mongoose models, JWT & bcrypt auth, strict role-based financial sanitization, Cloudinary image upload, PDFKit invoice generation, ExcelJS/PDF reports, and integration tests.
- `mobile/` — React Native Expo app (`.jsx`) with NativeWind (Tailwind CSS), React Navigation, separate Admin and Employee role-based dashboards & menus, POS billing, PDF printing, and full CRUD screens.

## Backend Setup (`backend/`)

1. Copy `.env.example` to `.env` and fill in your MongoDB Atlas URI, JWT secret, and Cloudinary credentials:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   ```
2. (Development only) Seed sample data:
   ```bash
   npm run seed
   ```
   Demo credentials created by the seed script:
   - **Admin:** `admin@mobileshop.com` / `password123`
   - **Employee:** `employee@mobileshop.com` / `password123`
3. Start the API server:
   ```bash
   npm run dev
   ```
4. Run integration tests (uses in-memory MongoDB):
   ```bash
   npm test
   ```

## Frontend Setup (`mobile/`)

1. Install dependencies:
   ```bash
   cd mobile
   npm install
   ```
2. If running on a physical device, set `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5000/api` in `mobile/.env` (Android emulator defaults to `http://10.0.2.2:5000/api`).
3. Start Expo:
   ```bash
   npx expo start
   ```
