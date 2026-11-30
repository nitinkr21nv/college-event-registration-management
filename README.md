# CampusPulse - University Event & Registration Platform

**Live Website:** [https://campuspulse-events.onrender.com](https://campuspulse-events.onrender.com)

> **Quick Access for Evaluators:** Open the live site above and use the **Instant Role Preview** buttons (**Student**, **Organizer**, or **Admin**) on the login screen—or sign up as a new student. *(Note: On free cloud hosting, the first request after 15 minutes of inactivity may take ~30 seconds to wake up.)*

A full-stack web platform where university administrators and event organizers create and manage campus events, and students discover events, register with live seat & deadline validation, obtain QR entry passes, earn learning hours & certificates, and manage bookings.

## Key Features

### Authentication & Role-Based Access (`student`, `organizer`, `admin`)
- Student registration and login (`POST /api/auth/register`, `POST /api/auth/login`)
- Passwords hashed with `bcryptjs` (`genSalt(10)`)
- Stateless JWT Bearer authentication (`jsonwebtoken`)

### Event Management
- Create events with `title`, `description`, `venue`, `date`, `registrationDeadline`, `maxCapacity`, `category`, `level`, `tags`, `learningHours`, and `agenda`
- Update or cancel events (`PUT /api/events/:id`, `PATCH /api/events/:id/cancel`)
- Display upcoming, past, and cancelled events (`GET /api/events`)
- Search events by title, category, date, venue, tags, or difficulty level
- Restricted to `organizer` (for events they own) and `admin`

### Event Registration & Validation
- Students register for upcoming events (`POST /api/events/:id/register`)
- Duplicate registration prevention (`409 Conflict`)
- Deadline enforcement (`400 Bad Request` when deadline passed)
- Capacity enforcement (`400 Bad Request` when event is full)
- Students view only their own registrations (`GET /api/registrations/my`) and cancel when permitted (`DELETE /api/registrations/:id`)
- Printable **QR Digital Event Passes** and **Verified Participation Certificates**

### Organizer Studio & Admin Console
- Retrieve registered students (`GET /api/events/:id/registrations`), restricted to the event's organizer or admin
- Track total registrations, available seats, and live registration status (`open`, `full`, `closed`, `cancelled`, `completed`)
- Search registered students by name, email, username, student ID, or ticket code
- Check in attendees (`PATCH /api/events/:id/registrations/:regId/attendance`) and export attendee rosters to CSV
- Admin analytics dashboard and user role management (`GET /api/admin/analytics`, `GET /api/admin/users`)

---

## Pre-Seeded Dataset (60 Events, 28 Users, 968 Registrations)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `gandharvkrishna94@campuspulse.edu` | `Student@123` |
| **Organizer** | `sarah.johnson@campuspulse.edu` | `Organizer@123` |
| **Admin** | `admin@campuspulse.edu` | `Admin@123` |

---

## API Endpoints Reference

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Login & receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Current user profile & dashboard KPIs |
| `POST` | `/api/events` | Organizer, Admin | Create an event |
| `GET` | `/api/events` | Public / Optional Auth | List, search & filter events |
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
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
4. Seed the database:
   ```bash
   npm run seed
   ```
5. Run API integration tests:
   ```bash
   npm test
   ```
6. Build & start on `http://localhost:5000`:
   ```bash
   npm run build
   npm start
   ```
