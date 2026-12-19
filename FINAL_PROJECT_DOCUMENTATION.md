# FoodRescue – Smart Food Surplus & NGO Matching Platform

**Final Academic Project Documentation Report**

---

## Chapter 1: Introduction

Food waste and urban food insecurity represent two interconnected socioeconomic and environmental challenges. Commercial hospitality establishments—including restaurants, hotels, bakeries, and event caterers—frequently generate edible surplus food at the conclusion of service periods. Simultaneously, verified non-governmental organizations (NGOs), community kitchens, and charitable shelters require consistent access to nutritious meals to support vulnerable populations.

**FoodRescue** is a full-stack web application developed using the MERN (MongoDB, Express.js, React, Node.js) technology stack. The platform establishes a structured, real-time digital coordination ecosystem connecting food donors, verified charitable organizations, volunteer delivery personnel, and platform administrators. By integrating role-based access control, automated food expiry enforcement, atomic reservation locking, geospatial distance matching, and OpenStreetMap-based route guidance, FoodRescue enables safe and accountable redistribution of surplus food before spoilage occurs.

---

## Chapter 2: Problem Statement

Manual and ad-hoc surplus food redistribution suffers from critical operational inefficiencies:

1. **Absence of Real-Time Surplus Visibility:** NGOs lack a centralized interface to discover available food quantities, dietary classifications, allergen disclosures, and remaining shelf life in real time.
2. **Perishability and Food Safety Risks:** Without automated expiry tracking and server-side validation, expired food items risk being requested or distributed.
3. **Allocation Conflicts:** Informal coordination via phone calls or messaging applications often results in multiple organizations attempting to claim the same surplus batch concurrently.
4. **Recipient Trust and Verification Gaps:** Donors require assurance that food donations are allocated exclusively to legitimate, verified charitable organizations.
5. **Lack of Last-Mile Delivery Coordination:** Restaurants and shelters frequently lack dedicated transport logistics and route guidance to move perishable meals quickly.
6. **Data Privacy Exposure:** Publicly displaying exact donor addresses, coordinates, and personal telephone numbers exposes participants to unauthorized contact and privacy risks.

---

## Chapter 3: Existing System

In conventional workflows without a dedicated matching platform, surplus food redistribution relies primarily on telephone calls, spreadsheets, and informal messaging groups. This existing approach exhibits several limitations:

- **Manual Discovery:** Donors must individually contact shelters to inquire about meal requirements, causing delays during narrow consumption windows.
- **No Standardized Data Model:** Critical safety metadata—such as preparation timestamp, expiry deadline, allergen composition, and serving count—is inconsistently communicated.
- **No Concurrency Control:** Multiple recipients may dispatch pickup personnel for the same donation, wasting volunteer effort.
- **No Audit Trail or Impact Metrics:** Organizations lack structured historical records of completed deliveries, rescued meal counts, or category-wise surplus trends.
- **Manual Route Planning:** Drivers rely on separate external tools without integrated pickup-to-drop-off coordination.

---

## Chapter 4: Proposed System

The proposed **FoodRescue** system digitizes and automates the complete surplus redistribution lifecycle through a centralized, role-based web platform:

1. **Dedicated Role Portals:** Separate authenticated dashboards for Restaurants/Donors, NGOs/Shelters, Volunteers, and Administrators.
2. **Structured Donation Publishing & Expiry Enforcement:** Donors list surplus food with preparation time, expiry deadline, allergens, and location coordinates, monitored by live client countdowns and backend expiry enforcement.
3. **Admin-Gated NGO Verification:** Only NGOs verified by an Administrator can submit requests or reserve surplus donations.
4. **Atomic Single-NGO Reservation:** Server-side atomic database updates ensure that each donation can be reserved by at most one NGO.
5. **Geospatial Matching & OSRM Routing:** Donations are sorted by Haversine distance for NGOs, and volunteers receive interactive OpenStreetMap routing via the OSRM driving API.
6. **Privacy-by-Design Redaction:** Sensitive contact numbers, street addresses, and exact coordinates are withheld from unauthenticated and unrelated users, and disclosed only to authorized parties involved in a transaction.
7. **Database-Backed Analytics:** Administrators monitor platform totals, category breakdowns, status distributions, and estimated meals rescued through live MongoDB aggregations.

---

## Chapter 5: Objectives

The primary objectives of the FoodRescue application are:

1. To design and implement a secure MERN-stack web application supporting four distinct user roles (`restaurant`, `ngo`, `volunteer`, `admin`).
2. To provide surplus food lifecycle management covering `Available`, `Requested`, `Reserved`, `Volunteer Assigned`, `Picked Up`, `In Transit`, `Delivered`, `Completed`, `Cancelled`, `Expired`, and `Rejected` states.
3. To enforce strict food safety rules through client countdown timers and backend expiry validation.
4. To guarantee exclusive donation reservation using atomic MongoDB update operations.
5. To restrict donation requests to administrator-verified NGOs.
6. To protect donor, NGO, and volunteer privacy through server-side response redaction.
7. To integrate OpenStreetMap and OSRM route directions for volunteer pickup and delivery execution.
8. To compute and visualize real-time impact statistics using MongoDB aggregation pipelines and interactive charts.

---

## Chapter 6: Software and Hardware Requirements

### 6.1 Software Requirements

| Component | Specification (Verified Environment) |
| :--- | :--- |
| **Operating System** | Microsoft Windows 10 / 11 (64-bit) or Linux / macOS |
| **Runtime Environment** | Node.js v24.21.0 |
| **Package Manager** | npm 11.19.0 |
| **Database Server** | MongoDB Community Server v8.3.2 |
| **Backend Framework** | Express.js 4.21.2 with Mongoose 8.9.5 |
| **Frontend Framework** | React 19.3.1 with Vite 8.4.3 |
| **Web Browser** | Modern Chromium-based browser (Chrome, Edge) or Firefox |
| **Code Editor** | Visual Studio Code (or equivalent IDE) |

### 6.2 Hardware Requirements

| Resource | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Processor** | Dual-Core 2.0 GHz x64 CPU | Quad-Core Intel i5 / AMD Ryzen 5 or higher |
| **Memory (RAM)** | 4 GB | 8 GB or higher |
| **Storage** | 2 GB free disk space | 10 GB SSD free space |
| **Network** | Local loopback for DB/API; Internet access for OSM/OSRM tiles | Broadband Internet connection |

---

## Chapter 7: Technology Stack

### 7.1 Frontend Technologies (`client/`)
- **React (`react` 19.3.1, `react-dom` 19.3.1):** Component-based Single Page Application (SPA) user interface.
- **Vite (`vite` 8.4.3):** Development server with API/WebSocket proxy (`http://127.0.0.1:5000`) and production bundler.
- **React Router DOM (`react-router-dom` 7.18.8):** Client-side navigation and role-protected routing.
- **Tailwind CSS (`tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5):** Utility-first responsive styling system.
- **Axios (`axios` 1.22.0):** HTTP client configured with JWT Bearer authorization interceptors.
- **Leaflet (`leaflet` 1.9.4):** Interactive OpenStreetMap rendering for pin-picking, nearby overviews, and route visualization.
- **Recharts (`recharts` 3.11.3):** Responsive SVG bar and pie charts for administrative analytics.
- **Socket.IO Client (`socket.io-client` 4.8.4):** Real-time notification transport layer.
- **Lucide React (`lucide-react` 1.94.0) & React Hot Toast (`react-hot-toast` 2.6.1):** UI iconography and toast alerts.

### 7.2 Backend Technologies (`server/`)
- **Node.js & Express.js (`express` 4.21.2):** Modular RESTful API server.
- **MongoDB & Mongoose (`mongoose` 8.9.5):** Document database modeling, schema validation, indexing, and aggregations.
- **JSON Web Tokens (`jsonwebtoken` 9.0.2) & `bcryptjs` (`2.4.3`):** Stateless authentication and salted password hashing.
- **Socket.IO (`socket.io` 4.8.1):** Authenticated WebSocket rooms (`user:<id>`, `role:<role>`).
- **Multer (`multer` 2.x) & Cloudinary (`cloudinary` 2.5.1):** Multipart image upload handling with local `/uploads` fallback.
- **Security & Middleware:** `helmet` (8.0.0), `cors` (2.8.5), `express-rate-limit` (7.5.0), `morgan` (1.10.0), `dotenv` (16.4.7).

---

## Chapter 8: Completed Implementation

This chapter documents the modules that have been fully implemented and verified against automated integration tests, production builds, and live browser execution.

### Module 8.1: Authentication and Role-Based Access Control

- **Module Introduction:** Manages user registration, credential authentication, profile retrieval/updates, and strict role-based authorization across the API and client router.
- **Purpose and Objectives:** Ensures only authenticated, active users can access protected resources and prevents privilege escalation across roles (`restaurant`, `ngo`, `volunteer`, `admin`).
- **Technologies Used:** Express.js, `jsonwebtoken`, `bcryptjs`, Mongoose `User` model, React Context API (`AuthContext.jsx`), and React Router (`ProtectedRoute.jsx`).
- **Architecture and Working:** Upon registration, `UserSchema.pre('save')` hashes passwords using `bcryptjs` (`genSalt(10)`). On login, `user.comparePassword()` verifies credentials and `signToken()` generates a signed JWT containing `id` and `role`. Protected routes execute `protect` (token verification and active-user check) followed by `authorize(...roles)`.
- **Frontend Implementation:** `LoginPage.jsx` and `RegisterPage.jsx` collect credentials and Bengaluru default coordinates (`12.9716, 77.5946`, editable). `AuthContext.jsx` persists the JWT in `localStorage` and hydrates the user via `/api/auth/me`. `ProtectedRoute.jsx` guards role dashboards and redirects unauthorized roles.
- **Backend Implementation:** Implemented in `server/controllers/authController.js` (`register`, `login`, `getMe`, `updateProfile`) and `server/middleware/authMiddleware.js` (`protect`, `optionalAuth`, `authorize`, `getJwtSecret`).
- **Database Interactions:** Reads and writes documents in the `users` collection and optionally creates a linked `ngos` document during NGO signup.
- **API Integration:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`.
- **Security Implementation:** `getJwtSecret()` enforces that `process.env.JWT_SECRET` is explicitly configured with no hardcoded fallback. Public registration restricts `role` to `['restaurant', 'ngo', 'volunteer']`, rejecting `admin` (`400`). Passwords use `select: false` so hashes are never returned in API responses. Deactivated accounts (`isActive === false`) are blocked (`403`).
- **Validation and Testing Performed:** Verified via `server/tests/api.test.js` (when `JWT_SECRET` is configured in the environment), confirming public admin registration rejection (`400`), successful registration (`201`) across roles, and authenticated login (`200`), as well as live browser login across all four dashboards.

### Module 8.2: Surplus Food Donation Management, Expiry Enforcement, and Privacy Redaction

- **Module Introduction:** Provides complete lifecycle management for surplus food listings alongside automated expiry tracking and privacy-preserving data redaction.
- **Purpose and Objectives:** Allows restaurants to publish detailed surplus items (quantity, category, food type, allergens, preparation/expiry times, pickup coordinates, and image) while preventing stale listings from remaining active and shielding private contact details from unauthorized viewers.
- **Technologies Used:** Express.js, Mongoose `Donation` model, `expiryService.js`, `geo.js`, `useCountdown.js`, `DonationCard.jsx`, `ExploreDonationsPage.jsx`, and `RestaurantDashboard.jsx`.
- **Architecture and Working:** Donations receive a unique `donationCode` (`FR-XXXXXX`) and computed `estimatedMeals`. Both a 30-second interval (`startExpiryScheduler`) and on-demand checks (`expireStaleDonations()`) update overdue `Available`/`Requested` listings to `Expired` and reject pending requests on expired items. Distance from a requesting NGO is computed using the Haversine formula (`calculateDistanceKm`).
- **Frontend Implementation:** `RestaurantDashboard.jsx` renders creation/editing forms with an interactive OpenStreetMap pin picker and allergen toggles. `DonationCard.jsx` uses `useCountdown(expiryTime)` to display a second-by-second countdown badge. `ExploreDonationsPage.jsx` provides keyword search, category/type/sorting filters, map overview, and a separate archived section for expired donations.
- **Backend Implementation:** Implemented in `server/controllers/donationController.js` (`createDonation`, `getDonations`, `getMyDonations`, `getDonationById`, `updateDonation`, `deleteDonation`, `cancelDonation`, `completeDonation`) and `server/services/expiryService.js`.
- **Database Interactions:** Performs indexed queries (`{ status: 1, expiryTime: 1 }`, `{ donor: 1, createdAt: -1 }`) and state-validated updates on `donations`, `donationrequests`, and `deliveries`.
- **API Integration:** `GET /api/donations`, `GET /api/donations/my`, `GET /api/donations/:id`, `POST /api/donations`, `PUT /api/donations/:id`, `PATCH /api/donations/:id/cancel`, `PATCH /api/donations/:id/complete`, `DELETE /api/donations/:id`.
- **Security Implementation:** `createDonation` and `updateDonation` validate `expiryTime > now` and `expiryTime > preparationTime`. Ownership checks restrict edits, cancellations, and deletions to the owning donor or admin (`403` otherwise) and only in eligible states. `canViewPrivateDonationDetails()` and `redactDonationPrivateDetails()` strip `location` coordinates, `phone`, `address`, and mask `pickupAddress` for unauthenticated or unrelated callers, exposing them only to the donor, admin, assigned NGO, or assigned volunteer.
- **Validation and Testing Performed:** Verified in `server/tests/api.test.js` (with `JWT_SECRET` set) for past-expiry rejection (`400`), public vs. donor vs. assigned NGO vs. unrelated NGO vs. assigned volunteer vs. unassigned volunteer privacy redaction, and `Delivered → Completed` transition (`200`), as well as live browser verification on `/explore` and `/dashboard/restaurant`.

### Module 8.3: NGO Verification Gate and Atomic Single-NGO Reservation

- **Module Introduction:** Implements organizational onboarding, administrative verification of NGOs/shelters, donation request submission, and conflict-free reservation locking.
- **Purpose and Objectives:** Guarantees that only verified NGOs can request surplus food and prevents multiple NGOs from reserving the same food donation simultaneously.
- **Technologies Used:** Express.js, Mongoose `NGO` and `DonationRequest` models, `requireVerifiedNgo` middleware, `ngoController.js`, `requestController.js`, and `NgoDashboard.jsx`.
- **Architecture and Working:** NGOs submit registration numbers, meal capacity, and shelter coordinates, starting in `pending` status. An Administrator reviews and approves (`verified`) or declines (`rejected`) the profile, synchronizing `User.isVerified`. When a verified NGO requests an eligible donation, the donation shifts from `Available` to `Requested`. Upon donor acceptance, `acceptRequest` performs an atomic `Donation.findOneAndUpdate` requiring `status: { $in: ['Available', 'Requested'] }` and `expiryTime: { $gt: now }`, setting `status: 'Reserved'`, auto-rejecting competing pending requests, and generating a `Delivery` assignment.
- **Frontend Implementation:** `NgoDashboard.jsx` displays a live verification banner, disables request buttons until verified, supports filtering and request withdrawal, and enables final delivery receipt confirmation (`Confirm Food Received`). `AdminDashboard.jsx` provides the `NGO Verification` review interface.
- **Backend Implementation:** Implemented in `server/controllers/ngoController.js`, `server/controllers/requestController.js`, and `server/middleware/authMiddleware.js` (`requireVerifiedNgo`).
- **Database Interactions:** Updates `ngos`, `users`, `donations`, `donationrequests`, `deliveries`, and `notifications`.
- **API Integration:** `GET /api/ngos/profile`, `POST /api/ngos/profile`, `PATCH /api/ngos/:id/verify`, `PATCH /api/ngos/:id/reject`, `POST /api/requests`, `GET /api/requests/donor`, `GET /api/requests/ngo`, `PATCH /api/requests/:id/accept`, `PATCH /api/requests/:id/reject`, `PATCH /api/requests/:id/cancel`.
- **Security Implementation:** `requireVerifiedNgo` enforces server-side verification status checks (`403` for unverified/pending/rejected NGOs). Ownership checks prevent one donor from accepting/rejecting another donor's requests. Atomic database filtering eliminates double-reservation race conditions (`409` or `400`).
- **Validation and Testing Performed:** Verified in `server/tests/api.test.js` (with `JWT_SECRET` set), confirming `403` rejection before admin verification, `200` verification, `201` request creation, and atomic blocking of the competing NGO's request acceptance; also verified in live browser sessions.

### Module 8.4: Volunteer Delivery Logistics and OpenStreetMap/OSRM Routing

- **Module Introduction:** Manages pickup assignment claiming, volunteer assignment by donors/admins, sequential delivery progress tracking, and interactive map routing.
- **Purpose and Objectives:** Coordinates last-mile pickup from restaurants to NGOs with real-time status visibility and driving route directions.
- **Technologies Used:** Express.js, Mongoose `Delivery` model, Leaflet (`LeafletMap.jsx`), OpenStreetMap tiles, OSRM Driving Routing API, and `VolunteerDashboard.jsx`.
- **Architecture and Working:** Available deliveries (`Pending Assignment`) can be claimed atomically by a volunteer via `Delivery.findOneAndUpdate({ _id, status: 'Pending Assignment', volunteer: null }, ...)` or assigned by a donor/admin. Subsequent updates validate sequential state transitions using `Delivery.canTransition()` (`Assigned → Picked Up → In Transit → Delivered`) and mirror the status onto the associated `Donation`.
- **Frontend Implementation:** `VolunteerDashboard.jsx` presents KPI cards, open pickups, active deliveries with single-click progression buttons, delivery history, and an embedded `LeafletMap` in `route` mode. `LeafletMap.jsx` renders pickup marker `A` and drop-off marker `B`, queries `router.project-osrm.org`, draws the GeoJSON polyline, and displays distance (`km`), estimated drive time (`mins`), and turn-by-turn steps (with a straight-line fallback).
- **Backend Implementation:** Implemented in `server/controllers/deliveryController.js` (`getAvailableDeliveries`, `getMyDeliveries`, `getDeliveries`, `acceptDelivery`, `assignVolunteer`, `updateDeliveryStatus`) and `server/models/Delivery.js`.
- **Database Interactions:** Updates `deliveries` and `donations` and persists status notifications for donors and NGOs.
- **API Integration:** `GET /api/deliveries/available`, `GET /api/deliveries/my`, `GET /api/deliveries`, `PATCH /api/deliveries/:id/accept`, `PATCH /api/deliveries/:id/assign`, `PATCH /api/deliveries/:id/status`.
- **Security Implementation:** `getAvailableDeliveries`, `getMyDeliveries`, and `getDeliveries` omit sensitive donor/NGO contact fields (`phone`, `address`) on list views. Only the assigned volunteer (or admin) can advance delivery status (`403` otherwise), and invalid state jumps are rejected (`400`).
- **Validation and Testing Performed:** Verified in `server/tests/api.test.js` (with `JWT_SECRET` set) for atomic volunteer claim, invalid status jump rejection (`Assigned → Delivered` returns `400`), and full sequential completion (`Picked Up → In Transit → Delivered`), and verified visually in browser (`1.5 km`, `3 mins`, route polyline and steps rendered).

### Module 8.5: Administrative Analytics and Platform Dashboard

- **Module Introduction:** Aggregates real-time operational data from MongoDB to provide platform-wide metrics for public visitors, role dashboards, and administrators.
- **Purpose and Objectives:** Replaces static indicators with live database statistics covering rescued meals, estimated INR (`₹`) value saved, donation statuses, and category trends.
- **Technologies Used:** MongoDB Aggregation Framework, Express.js (`adminController.js`), Recharts (`BarChart`, `PieChart`, `ResponsiveContainer`), `LandingPage.jsx`, and `AdminDashboard.jsx`.
- **Architecture and Working:** `getPlatformAnalytics` executes parallel `countDocuments` and `$group`/`$dateToString` aggregations across `User`, `NGO`, `Donation`, `Delivery`, and `Report` collections. `getDashboardStats` serves role-scoped KPIs, and `getPublicStats` serves non-sensitive totals to the landing page.
- **Frontend Implementation:** `AdminDashboard.jsx` displays KPI cards (with `₹` value calculated at `₹80/meal` in `en-IN` locale), category bar chart, status distribution pie chart, 7-day trend bar chart, user table, NGO verification list, donation monitor, and reports view.
- **Backend Implementation:** Implemented in `server/controllers/adminController.js` (`getPublicStats`, `getDashboardStats`, `getPlatformAnalytics`, `getAllUsers`, `toggleUserStatus`, `getAllDonationsAdmin`, `getVolunteersList`).
- **Database Interactions:** Read-only aggregation pipelines and filtered queries across core collections; `toggleUserStatus` updates `User.isActive`.
- **API Integration:** `GET /api/stats/public`, `GET /api/dashboard/stats`, `GET /api/admin/analytics`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/donations`, `GET /api/admin/volunteers`.
- **Security Implementation:** Administrative routes are protected by `protect` and `authorize('admin')`. User passwords are excluded (`.select('-password')`), and administrators are prevented from deactivating their own account (`400`).
- **Validation and Testing Performed:** `GET /api/admin/analytics` verified in `server/tests/api.test.js` (asserting `completedDonations` and `estimatedMealsRescued`), and live browser verification confirmed KPI cards and all three Recharts charts render accurately; `oxlint` (`0` errors) and `vite build` passed.

---

## Chapter 9: Pending Implementation

The following modules/items are currently classified as **Pending Implementation**:

1. **Multi-Client Real-Time Socket.IO Event Push Automated Verification** — *Pending Implementation*
2. **Cloudinary Remote Image Upload Verification** — *Pending Implementation*
3. **Automated Integration Tests for Reports Submission, Admin Report Resolution, and User Status Toggling** — *Pending Implementation*
4. **Automated Environment Loading in Integration Test Runner** — *Pending Implementation*
5. **Unauthenticated NGO Directory Contact Field Restriction (`GET /api/ngos`)** — *Pending Implementation*
