# Book-Us — Creator Scheduling, Booking & Monetization Platform

**Live Demo:** [book-us-three.vercel.app](https://book-us-three.vercel.app)

Book-Us is a full-stack appointment scheduling and monetization web application built for creators, mentors, and consultants. Creators get a personalized public booking storefront (`/u/:slug`), configure services and weekly working hours, sync Google Calendar with automatic Google Meet links, accept Stripe payments, and withdraw earnings from an integrated wallet.

---

## Features

### Creator Workspace
- **Email OTP Authentication:** Secure 2-step registration with 6-digit auto-expiring email verification codes, `bcryptjs` password hashing, and JWT sessions.
- **Custom Public Storefront (`/u/:slug`):** Shareable profile page with customizable bio, avatar, timezone, and unique URL slug.
- **Services Management:** Create, edit, activate/deactivate, or delete free and paid 1:1 session offerings with custom durations and pricing.
- **Weekly Availability & Buffers:** Configure active days (`0`–`6`), daily start/end windows, and buffer minutes between consecutive bookings.
- **Google Calendar & Google Meet Sync:** OAuth2 integration that reads personal calendar busy intervals to prevent conflicts, auto-generates Google Meet links on confirmation, and deletes events upon cancellation.
- **Bookings Dashboard & Analytics:** Track total bookings, upcoming calls, and wallet balance, filter appointments by status, and update session statuses.
- **Earnings Wallet & Withdrawals:** View real-time wallet balance, inspect credit/debit transaction ledgers, and submit payout requests.

### Guest Booking Experience
- **No-Login Storefront:** Visitors select a service, pick an open date and time slot, and book without creating an account.
- **Double-Booking Prevention:** Interval overlap engine filters out occupied bookings, buffer times, and Google Calendar busy blocks both during slot discovery and at booking submission.
- **Stripe Checkout & Instant Confirmation:** Seamless Stripe Checkout flow for paid sessions, automated HTML email confirmations, and one-click "Add to Google Calendar" links.

### Admin Oversight Portal
- **Isolated Admin Console (`/admin/dashboard`):** Separate admin authentication and role-based access control.
- **Platform Metrics & Moderation:** Monitor total creators, bookings, gross revenue, and pending payouts, moderate creator accounts, and approve or reject withdrawal requests (with automatic wallet refunds on rejection).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database** | MongoDB, Mongoose ODM (with TTL indexes & atomic `$inc` updates) |
| **Integrations** | Stripe API, Google Calendar v3 API (`googleapis`), Nodemailer (SMTP) |
| **Deployment** | Vercel (SPA rewrite rules configured via `vercel.json`) |

---

## Project Structure

```text
book-us/
├── backend/
│   ├── controllers/        # Auth, services, availability, public slots, bookings, Google OAuth, payments, admin
│   ├── middleware/         # JWT verification (protect) & role guard (adminOnly)
│   ├── models/             # User, EmailOtp, Service, Availability, Booking, WalletTransaction, Withdrawal
│   ├── routes/             # Modular Express REST API routes
│   ├── utils/              # Overlap detection, OTP mailer, slugify, Google Calendar, notifications, wallet ledger
│   ├── server.js           # Express app setup, middleware, route mounting & MongoDB connection
│   └── package.json
│
└── frontend/
    ├── public/             # Static assets & SPA redirect rules (_redirects)
    ├── src/
    │   ├── admin/          # AdminLoginPage, AdminDashboardPage
    │   ├── api/            # Axios client with JWT interceptor & domain API modules
    │   ├── assets/         # Reusable style constants (dummyStyles.jsx), icons, avatars & fonts
    │   ├── components/     # Shared authenticated workspace layout (AppLayout.jsx)
    │   ├── pages/          # Auth, Dashboard, Services, Availability, Bookings, Payments, Profile, PublicBooking & legal pages
    │   ├── App.jsx         # Client-side routing & ProtectedRoute / AdminRoute guards
    │   └── main.jsx
    ├── vercel.json         # Vercel SPA fallback configuration
    ├── vite.config.js
    └── package.json
```

---

## Database Models

- **`User`:** Creator profile, hashed password, unique `slug`, `timezone`, `walletBalance`, and `googleTokens`.
- **`EmailOtp`:** Temporary 6-digit signup verification codes with a MongoDB TTL auto-expiry index.
- **`Service`:** Bookable session offerings (`title`, `description`, `duration`, `price`, `isActive`) linked to a creator.
- **`Availability`:** Creator's 7-day weekly working hours (`dayOfWeek`, `enabled`, `startTime`, `endTime`) and `bufferMinutes`.
- **`Booking`:** Scheduled appointments linking `creator` and `service` with guest details, `startTime`/`endTime`, `status`, `paymentStatus`, `meetingLink`, and `googleEventId`.
- **`WalletTransaction`:** Credit and debit audit ledger for booking earnings and withdrawals.
- **`Withdrawal`:** Creator payout requests (`amount`, `payoutDetails`, `status`: `pending` / `approved` / `rejected`).

---

## API Overview

| Prefix | Access | Description |
| :--- | :--- | :--- |
| `/api/auth` | Public / Creator | Send OTP, register, login, get current user, update profile |
| `/api/services` | Creator (`JWT`) | CRUD operations for creator services |
| `/api/availability` | Creator (`JWT`) | Fetch and update weekly working hours and buffer time |
| `/api/public` | Public | Fetch creator storefront by slug, get available slots, create booking |
| `/api/bookings` | Creator (`JWT`) | List creator bookings, fetch dashboard KPIs, update booking status |
| `/api/google` | Creator (`JWT`) | Generate Google OAuth consent URL, handle callback, disconnect calendar |
| `/api/payments` | Public / Creator | Verify Stripe checkout session, fetch wallet ledger, request withdrawal |
| `/api/admin` | Admin (`JWT`) | Admin login, platform overview, user moderation, booking logs, payout reviews |

---

## Local Setup & Installation

### 1. Clone the Repository
```bash
git clone [https://github.com/Sarvesh0033/book-us.git](https://github.com/Sarvesh0033/book-us.git)
cd book-us
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
FRONTEND_URL=http://localhost:5173

EMAIL_USER=your_smtp_email@gmail.com
EMAIL_PASS=your_smtp_app_password

STRIPE_SECRET_KEY=your_stripe_secret_key

GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/google/callback

ADMIN_EMAIL=admin@bookus.com
ADMIN_PASSWORD=your_admin_password
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

Create a `.env` file inside `frontend/`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:
```bash
npm run dev
```

---

## Author

**Sarvesh** — [@Sarvesh0033](https://github.com/Sarvesh0033)
