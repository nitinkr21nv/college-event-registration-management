# Mohandas College Event & Registration Management System

A full-stack MERN (**MongoDB, Express.js, React, Node.js**) platform where college administrators and event organizers create and manage campus events, and students discover events, register with seat/deadline validation, obtain QR entry passes, earn learning hours & certificates, and manage bookings.

## Key Features

### Core Assignment Requirements (All 27 Fulfilled)
- **Authentication & Role-Based Access Control (`student`, `organizer`, `admin`)**:
  - Student registration and login (`POST /api/auth/register`, `POST /api/auth/login`)
  - Passwords hashed with `bcryptjs` (`genSalt(10)`)
  - Stateless JWT Bearer authentication (`jsonwebtoken`)
- **Event Management**:
  - Create events with `title`, `description`, `venue`, `date`, `registrationDeadline`, `maxCapacity`, `category`, `level`, `tags`, `learningHours`, and `agenda`
  - Update or cancel events (`PUT /api/events/:id`, `PATCH /api/events/:id/cancel`)
  - Display upcoming, past, and cancelled events (`GET /api/events`)
  - Search events by title, category, date, venue, tags, or difficulty level
  - Strictly restricted to `organizer` (for events they own) and `admin`
- **Event Registration & Validation**:
  - Students register for upcoming events (`POST /api/events/:id/register`)
  - Duplicate registration prevention (`409 Conflict`)
  - Deadline enforcement (`400 Bad Request` when deadline passed)
  - Capacity enforcement (`400 Bad Request` when event is full)
  - Students can view only their own registrations (`GET /api/registrations/my`) and cancel when permitted (`DELETE /api/registrations/:id`)
- **Organizer Dashboard APIs**:
  - Retrieve registered students (`GET /api/events/:id/registrations`), restricted to the event's organizer or admin
  - Track total registrations, available seats, and live registration status (`open`, `full`, `closed`, `cancelled`, `completed`)
  - Search registered students by name, email, username, student ID, or ticket code
  - Check in attendees (`PATCH /api/events/:id/registrations/:regId/attendance`) and export attendee rosters to CSV

### Extra Features & Seeded Data
- **60 Realistic College Events** seeded into MongoDB (`college_events_db`) across 8 categories (`Technology`, `Cultural`, `Sports`, `Workshop`, `Seminar`, `Hackathon`, `Arts`, `Career`), including upcoming featured events, past completed events, an intentionally full event (`20/20`), an intentionally deadline-closed event, and cancelled events.
- **28 Seeded Users** (1 Admin, 6 Faculty/Club Organizers, 21 Students) and **960+ Registrations**.
- **QR Digital Event Passes** (`TicketModal`) with printable ticket codes.
- **Verifiable Digital Certificates & Learning Hours** (`CertificateModal`) earned upon attendance check-in.
- **Interactive Event Calendar** plotting all 60 events by date.
- **Real-Time Notifications Center** for booking confirmations, cancellations, reminders, and certificates.
- **Admin Console** with category analytics, top events, and user role management.

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `gandharvkrishna94@mohandas.edu` | `Student@123` |
| **Organizer** | `sarah.johnson@mohandas.edu` | `Organizer@123` |
| **Admin** | `admin@mohandas.edu` | `Admin@123` |

---

## API Endpoints Reference

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Login & receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Current user profile & dashboard KPIs |
| `POST` | `/api/events` | Organizer, Admin | Create an event |
| `GET` | `/api/events` | Public / Optional Auth | List, search & filter events (`search`, `category`, `date`, `timeframe`, `page`, `limit`) |
| `GET` | `/api/events/:id` | Public / Optional Auth | Get single event details & seat status |
| `PUT` | `/api/events/:id` | Event Owner / Admin | Update or cancel an event |
| `PATCH` | `/api/events/:id/cancel` | Event Owner / Admin | Cancel an event and notify attendees |
| `POST` | `/api/events/:id/register` | Student | Register for an upcoming event |
| `GET` | `/api/registrations/my` | Student | View own registrations |
| `DELETE` | `/api/registrations/:id` | Owner Student / Admin | Cancel a registration |
| `GET` | `/api/events/:id/registrations` | Event Owner / Admin | View & search registered attendees (`?search=`) |
| `PATCH` | `/api/events/:id/registrations/:regId/attendance` | Event Owner / Admin | Mark student as attended & issue certificate |
| `GET` | `/api/organizer/dashboard` | Organizer, Admin | Organizer summary metrics & managed events |
| `GET` | `/api/admin/analytics` | Admin | Platform-wide statistics |
| `GET` | `/api/admin/users` | Admin | List/search users |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Update a user's role |
| `GET` | `/api/notifications` | Authenticated | Get user notifications |
| `GET` | `/api/health` | Public | Database & service health check |

---

## Running Locally

1. Ensure MongoDB is running on `mongodb://127.0.0.1:27017/college_events_db`.
2. Install dependencies for both backend and frontend:
   ```bash
   npm run install:all
   ```
3. Copy `backend/.env.example` to `backend/.env` and customize `JWT_SECRET` if needed:
   ```bash
   cp backend/.env.example backend/.env
   ```
4. Seed the database with 60 events, 28 users, and registrations:
   ```bash
   npm run seed
   ```
5. Run the automated API integration tests:
   ```bash
   npm test
   ```
6. Build the frontend & start the full-stack server on `http://localhost:5000`:
   ```bash
   npm run build
   npm start
   ```
   Or run backend (`npm run dev:backend`) and Vite dev server (`npm run dev:frontend`) separately during development.
