# FoodRescue – Smart Food Surplus & NGO Matching Platform

FoodRescue is a full-stack MERN (MongoDB, Express.js, React, Node.js) web application connecting restaurants, hotels, and event organizers with verified NGOs, shelters, and volunteer drivers to rescue surplus food before it goes to waste.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Folder Structure](#folder-structure)
- [Database Models](#database-models)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running Frontend & Backend](#running-frontend--backend)
- [Demo Credentials](#demo-credentials)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Future Enhancements](#future-enhancements)

---

## Problem Statement

Every day, restaurants, hotels, and catering events discard large volumes of safe, edible surplus food while local shelters and community kitchens face food insecurity. Coordination bottlenecks, lack of real-time visibility into food expiry windows, unverified recipients, and missing delivery logistics prevent efficient redistribution.

## Proposed Solution

FoodRescue provides a real-time, role-based platform where:
1. **Restaurants / Donors** publish surplus food listings with preparation/expiry timestamps, allergens, photos, and pickup coordinates.
2. **Admin-Verified NGOs & Shelters** discover nearby surplus food sorted by distance and expiry, submit pickup requests, and confirm delivery receipt.
3. **Atomic Reservation Locking** prevents multiple NGOs from reserving the same donation concurrently.
4. **Volunteers** claim pickup assignments and navigate between donors and NGOs using **OpenStreetMap** and **OSRM** route directions while updating live delivery progress.
5. **Socket.IO** pushes real-time notifications across all roles, and a background expiry scheduler automatically locks expired food.

---

## Key Features

- **Role-Based Dashboards:** Dedicated portals for Restaurant, NGO, Volunteer, and Admin.
- **Donation Lifecycle Workflow:** `Available → Requested → Reserved → Volunteer Assigned → Picked Up → In Transit → Delivered → Completed` (plus `Cancelled`, `Expired`, `Rejected`).
- **Live Expiry Countdowns & Enforcement:** Second-by-second countdown badges on donation cards; backend auto-expiry job and request/reservation guards.
- **NGO Verification Gate:** Only Admin-verified NGOs can request or reserve surplus donations.
- **Real-Time Notifications:** Instant Socket.IO alerts + persistent notification inbox.
- **Interactive Maps & Routing:** OpenStreetMap pin-picker, nearby donation map view, and OSRM driving route directions.
- **Admin Impact Analytics:** Live MongoDB aggregations rendered with Recharts (category breakdown, status distribution, 7-day trend, meals rescued).
- **Reports & Complaints:** Any user can submit issues for Admin investigation and resolution.

---

## Technology Stack

**Frontend:**
- React 19 (Vite, JavaScript)
- React Router DOM
- Tailwind CSS v4
- Axios
- Lucide React Icons
- Socket.IO Client
- Recharts
- Leaflet (OpenStreetMap + OSRM Routing)
- React Hot Toast

**Backend:**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JWT (`jsonwebtoken`) & `bcryptjs`
- Socket.IO
- Multer + Cloudinary (with automatic local disk `/uploads` fallback)
- Helmet, CORS, Express Rate Limit, Morgan

---

## System Architecture

```text
[ React + Vite SPA ]  <-- REST (Axios + JWT) -->  [ Express.js REST API ]  <--> [ MongoDB ]
        ^                                                    |
        |--------- WebSockets (Socket.IO JWT Room) ----------+
        |
        +--- OpenStreetMap Tiles & OSRM Routing API
```

---

## Folder Structure

```text
FoodRescue/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # Navbar, Footer, DashboardLayout, DonationCard, LeafletMap, ConfirmDialog, etc.
│   │   ├── context/          # AuthContext, SocketContext
│   │   ├── dashboards/       # RestaurantDashboard, NgoDashboard, VolunteerDashboard, AdminDashboard
│   │   ├── hooks/            # useCountdown
│   │   ├── pages/            # LandingPage, ExploreDonationsPage, LoginPage, RegisterPage
│   │   ├── services/         # Axios instance & asset URL resolver
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/               # db.js, cloudinary.js
│   ├── controllers/          # auth, ngo, donation, request, delivery, notification, report, admin
│   ├── middleware/           # authMiddleware, errorMiddleware, uploadMiddleware
│   ├── models/               # User, NGO, Donation, DonationRequest, Delivery, Notification, Report
│   ├── routes/               # Modular Express routers
│   ├── services/             # notificationService, expiryService
│   ├── sockets/              # socketHandler (Socket.IO rooms & emitters)
│   ├── tests/                # Node native integration test suite
│   ├── uploads/              # Local image upload fallback storage
│   ├── utils/                # ApiError, asyncHandler, geo, seed.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Database Models

1. **User:** Authentication credentials (hashed password), role (`restaurant`, `ngo`, `volunteer`, `admin`), contact details, coordinates, verification flag, volunteer vehicle/status.
2. **NGO:** Organization name, registration number, type, meal capacity, address, coordinates, verification status (`pending`, `verified`, `rejected`).
3. **Donation:** Auto-generated `donationCode`, donor ref, food details, quantity/unit, estimated meals, food type, prep/expiry timestamps, pickup address & lat/lng, allergens, image URL, workflow status.
4. **DonationRequest:** Links `Donation`, `NGO` user/profile, and `Donor`, with message, requested servings, and status (`Pending`, `Accepted`, `Rejected`, `Cancelled`).
5. **Delivery:** Links `Donation`, `Donor`, `NGO`, and `Volunteer` with pickup/dropoff coordinates, distance, timestamps, and status (`Pending Assignment`, `Assigned`, `Picked Up`, `In Transit`, `Delivered`).
6. **Notification:** Recipient ref, notification type, title, message, related donation/delivery refs, read flag.
7. **Report:** Reporter ref, target type/refs, subject, description, severity, status (`open`, `investigating`, `resolved`, `dismissed`), admin notes.

---

## Installation & Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection URI)

### 1. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and update values as needed:
```bash
cd ../server
cp .env.example .env
```
Replace the `JWT_SECRET` placeholder with a long, randomly generated private value before starting the server. For deployments, also set `MONGO_URI` to the deployment's MongoDB connection string and `CLIENT_URL` to the frontend's origin; keep `.env` out of version control.

---

## Environment Variables

`server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/foodrescue
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```
> **Note:** Leaving `CLOUDINARY_*` empty uses local disk storage (`server/uploads/`) served at `/uploads/...`; configure Cloudinary for persistent media storage in production.

---

## Running Frontend & Backend

### Seed Demo Data (Optional, Recommended)
```bash
cd server
npm run seed
```

### Start Backend Server
```bash
cd server
npm run dev
# Server runs on http://localhost:5000
```

### Start Frontend Development Server
```bash
cd client
npm run dev
# Client runs on http://localhost:5173
```

---

## Demo Credentials & Sample Data (Bengaluru, Karnataka, India)

Default map center and form coordinates use **Bengaluru, Karnataka, India** (`12.9716, 77.5946`), while all address, latitude, and longitude fields remain fully editable for any city or region. Estimated rescued food value is displayed in **INR (₹)**.

All seeded demo accounts use password: `Password123!`

| Role | Email | Location | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@foodrescue.org` | Vidhana Soudha Rd, Bengaluru (`12.9796, 77.5912`) | Full analytics, NGO verification, user & report management |
| **Restaurant 1** | `restaurant@foodrescue.org` | 100 Feet Rd, Indiranagar, Bengaluru (`12.9784, 77.6408`) | Publish food, accept/reject NGO requests |
| **Restaurant 2** | `bakery@foodrescue.org` | MG Road, Ashok Nagar, Bengaluru (`12.9756, 77.6066`) | Surplus bakery, fruit crates & breakfast items |
| **NGO (Verified)** | `ngo@foodrescue.org` | 80 Feet Rd, Koramangala 4th Block, Bengaluru (`12.9352, 77.6245`) | Approved (`NGO-KA-2021-8842`) to request & reserve food |
| **NGO (Pending)** | `pendingngo@foodrescue.org` | 11th Cross, Malleswaram, Bengaluru (`13.0035, 77.5704`) | Demonstrates verification gate before admin approval |
| **Volunteer** | `volunteer@foodrescue.org` | 4th Block, Jayanagar, Bengaluru (`12.9299, 77.5838`) | Claim pickups, OSRM routing, update delivery progress |

---

## API Documentation

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register as `restaurant`, `ngo`, or `volunteer`
- `POST /api/auth/login` — Login and receive JWT
- `GET /api/auth/me` — Get current authenticated user profile
- `PUT /api/auth/profile` — Update user profile

### NGOs (`/api/ngos`)
- `GET /api/ngos` — List verified NGOs (or all NGOs for Admin)
- `GET /api/ngos/profile` — Get current NGO verification profile
- `POST /api/ngos/profile` — Submit/update NGO verification details
- `PATCH /api/ngos/:id/verify` — Admin: verify an NGO
- `PATCH /api/ngos/:id/reject` — Admin: reject an NGO with reason

### Donations (`/api/donations`)
- `GET /api/donations` — Search, filter, and sort active/expired donations (nearest first)
- `GET /api/donations/my` — Restaurant: list own donations
- `GET /api/donations/:id` — Get single donation + delivery details
- `POST /api/donations` — Restaurant: publish donation (`multipart/form-data`)
- `PUT /api/donations/:id` — Restaurant: edit eligible donation
- `PATCH /api/donations/:id/cancel` — Restaurant/Admin: cancel donation
- `PATCH /api/donations/:id/complete` — NGO/Restaurant/Admin: mark `Delivered` → `Completed`
- `DELETE /api/donations/:id` — Restaurant/Admin: delete eligible donation

### Donation Requests (`/api/requests`)
- `POST /api/requests` — Verified NGO: request a donation
- `GET /api/requests/donor` — Restaurant: view incoming NGO requests
- `GET /api/requests/ngo` — NGO: view own requests & tracking
- `PATCH /api/requests/:id/accept` — Restaurant: atomically reserve donation & create delivery
- `PATCH /api/requests/:id/reject` — Restaurant: reject request
- `PATCH /api/requests/:id/cancel` — NGO: withdraw pending request

### Deliveries (`/api/deliveries`)
- `GET /api/deliveries/available` — Volunteer: open pickup assignments
- `GET /api/deliveries/my` — Volunteer: assigned & past deliveries
- `GET /api/deliveries` — Role-scoped deliveries list
- `PATCH /api/deliveries/:id/accept` — Volunteer: claim assignment
- `PATCH /api/deliveries/:id/assign` — Restaurant/Admin: assign volunteer
- `PATCH /api/deliveries/:id/status` — Volunteer: transition `Assigned → Picked Up → In Transit → Delivered`

### Notifications, Reports & Admin Analytics
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `POST /api/reports`, `GET /api/reports`, `PATCH /api/reports/:id` (Admin)
- `GET /api/stats/public`, `GET /api/dashboard/stats`
- `GET /api/admin/analytics`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/donations`

---

## Testing

Run the backend end-to-end API integration test suite:
```bash
cd server
npm test
```

Run frontend lint & production build:
```bash
cd client
npm run lint
npm run build
```

---

## Screenshots

- *Landing Page:* Hero showcase, live platform metrics, workflow, and available donations.
- *Role Dashboards:* Dedicated green-and-white SaaS sidebars for Restaurant, NGO, Volunteer (with OpenStreetMap + OSRM route map), and Admin (with Recharts impact charts).

---

## Future Enhancements

- SMS / Push notifications for urgent pickups nearing expiry.
- Multi-stop batch routing for volunteers collecting from multiple restaurants.
- Automated cold-chain temperature checklists during transit.
- Tax deduction receipt PDF generation for restaurant donors.
