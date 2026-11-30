require('dotenv').config();
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Registration = require('../src/models/Registration');
const Notification = require('../src/models/Notification');

async function runTests() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const req = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return { status: res.status, data };
  };

  const createdIds = {
    users: [],
    events: [],
    registrations: [],
  };

  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  };

  try {
    console.log('\nRunning College Event & Registration Management API Tests...\n');

    await test('1. Health check & 60+ seeded events in MongoDB', async () => {
      const { status, data } = await req('/health');
      assert.equal(status, 200);
      assert.equal(data.database, 'connected');
      assert.ok(data.counts.events >= 60, `Expected >=60 events, got ${data.counts.events}`);
    });

    const uniqueEmail = `test.student.${Date.now()}@campuspulse.edu`;
    let studentToken = '';
    let studentId = '';

    await test('2. Student registration with bcrypt password hashing & JWT', async () => {
      const { status, data } = await req('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Verification Student',
          email: uniqueEmail,
          password: 'TestPassword123!',
          department: 'Computer Science & Engineering',
          year: '3rd Year',
        }),
      });
      assert.equal(status, 201);
      assert.ok(data.token);
      assert.equal(data.user.role, 'student');
      studentToken = data.token;
      studentId = data.user._id;
      createdIds.users.push(studentId);

      const dbUser = await User.findById(studentId).select('+password');
      assert.notEqual(dbUser.password, 'TestPassword123!');
      assert.ok(dbUser.password.startsWith('$2'));
    });

    await test('3. Student login returns valid JWT', async () => {
      const { status, data } = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: uniqueEmail, password: 'TestPassword123!' }),
      });
      assert.equal(status, 200);
      assert.ok(data.token);
      studentToken = data.token;
    });

    await test('4. Restrict event creation: student receives 403 Forbidden', async () => {
      const { status } = await req('/events', {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          title: 'Unauthorized Event',
          description: 'Should be blocked for student role',
          venue: 'Lab 1',
          date: new Date(Date.now() + 86400000 * 5).toISOString(),
          registrationDeadline: new Date(Date.now() + 86400000 * 3).toISOString(),
          maxCapacity: 20,
        }),
      });
      assert.equal(status, 403);
    });

    let orgToken1 = '';
    let orgToken2 = '';
    await test('5. Organizer logins succeed', async () => {
      const r1 = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'sarah.johnson@campuspulse.edu', password: 'Organizer@123' }),
      });
      assert.equal(r1.status, 200);
      orgToken1 = r1.data.token;

      const r2 = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'cultural@campuspulse.edu', password: 'Organizer@123' }),
      });
      assert.equal(r2.status, 200);
      orgToken2 = r2.data.token;
    });

    await test('6. Validate event dates and capacity on creation', async () => {
      const badDeadline = await req('/events', {
        method: 'POST',
        headers: { Authorization: `Bearer ${orgToken1}` },
        body: JSON.stringify({
          title: 'Invalid Deadline Event',
          description: 'Deadline after event date should fail',
          venue: 'Tech Lab A',
          category: 'Technology',
          date: new Date(Date.now() + 86400000 * 5).toISOString(),
          registrationDeadline: new Date(Date.now() + 86400000 * 10).toISOString(),
          maxCapacity: 30,
        }),
      });
      assert.equal(badDeadline.status, 400);

      const badCap = await req('/events', {
        method: 'POST',
        headers: { Authorization: `Bearer ${orgToken1}` },
        body: JSON.stringify({
          title: 'Invalid Capacity Event',
          description: 'Zero capacity should fail',
          venue: 'Tech Lab A',
          category: 'Technology',
          date: new Date(Date.now() + 86400000 * 5).toISOString(),
          registrationDeadline: new Date(Date.now() + 86400000 * 3).toISOString(),
          maxCapacity: 0,
        }),
      });
      assert.equal(badCap.status, 400);
    });

    let createdEventId = '';
    await test('7. POST /api/events creates an event for authorized organizer', async () => {
      const futureEventDate = new Date(Date.now() + 86400000 * 12);
      const futureDeadline = new Date(Date.now() + 86400000 * 10);
      const { status, data } = await req('/events', {
        method: 'POST',
        headers: { Authorization: `Bearer ${orgToken1}` },
        body: JSON.stringify({
          title: 'Integration Test Robotics Workshop',
          description: 'Automated test event verifying full lifecycle',
          category: 'Technology',
          venue: 'Robotics Lab 101',
          date: futureEventDate.toISOString(),
          registrationDeadline: futureDeadline.toISOString(),
          maxCapacity: 2,
          tags: ['Robotics', 'Testing'],
        }),
      });
      assert.equal(status, 201);
      assert.equal(data.event.availableSeats, 2);
      createdEventId = data.event._id;
      createdIds.events.push(createdEventId);
    });

    await test('8. GET /api/events supports search by title, category, upcoming & past', async () => {
      const searchRes = await req('/events?search=Blockchain&category=Technology');
      assert.equal(searchRes.status, 200);
      assert.ok(searchRes.data.events.some((e) => e.title.includes('Blockchain')));

      const pastRes = await req('/events?timeframe=past&limit=30');
      assert.equal(pastRes.status, 200);
      assert.ok(pastRes.data.events.length >= 15);
    });

    await test('9. GET /api/events/:id returns details & meaningful error for invalid ID', async () => {
      const ok = await req(`/events/${createdEventId}`);
      assert.equal(ok.status, 200);
      assert.equal(ok.data.event.title, 'Integration Test Robotics Workshop');

      const invalid = await req('/events/not-a-valid-id');
      assert.equal(invalid.status, 400);
      assert.ok(invalid.data.message.toLowerCase().includes('invalid'));

      const missing = await req('/events/507f1f77bcf86cd799439011');
      assert.equal(missing.status, 404);
    });

    await test('10. PUT /api/events/:id enforces organizer ownership & updates event', async () => {
      const forbidden = await req(`/events/${createdEventId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${orgToken2}` },
        body: JSON.stringify({ venue: 'Hijacked Hall' }),
      });
      assert.equal(forbidden.status, 403);

      const ok = await req(`/events/${createdEventId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${orgToken1}` },
        body: JSON.stringify({ venue: 'Robotics Lab 202' }),
      });
      assert.equal(ok.status, 200);
      assert.equal(ok.data.event.venue, 'Robotics Lab 202');
    });

    let createdRegId = '';
    await test('11. POST /api/events/:id/register registers student & prevents duplicate', async () => {
      const ok = await req(`/events/${createdEventId}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(ok.status, 201);
      assert.equal(ok.data.availableSeats, 1);
      createdRegId = ok.data.registration._id;
      createdIds.registrations.push(createdRegId);

      const dup = await req(`/events/${createdEventId}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(dup.status, 409);
    });

    await test('12. Reject registration when event is full or deadline passed', async () => {
      const fullEventsRes = await req('/events?search=Cloud Native');
      const fullEvent = fullEventsRes.data.events.find((e) => e.isFull);
      assert.ok(fullEvent, 'Seeded full event should exist');
      const fullAttempt = await req(`/events/${fullEvent._id}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(fullAttempt.status, 400);
      assert.ok(fullAttempt.data.message.toLowerCase().includes('full'));

      const closedEventsRes = await req('/events?search=Campus Placement');
      const closedEvent = closedEventsRes.data.events.find((e) => e.isDeadlinePassed);
      assert.ok(closedEvent, 'Seeded deadline-passed event should exist');
      const closedAttempt = await req(`/events/${closedEvent._id}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(closedAttempt.status, 400);
      assert.ok(closedAttempt.data.message.toLowerCase().includes('deadline'));
    });

    await test('13. GET /api/registrations/my returns only own registrations', async () => {
      const res = await req('/registrations/my', {
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(res.status, 200);
      assert.equal(res.data.registrations.length, 1);
      assert.equal(res.data.registrations[0].student.toString(), studentId);
    });

    await test('14. GET /api/events/:id/registrations organizer roster & student search', async () => {
      const stuForbidden = await req(`/events/${createdEventId}/registrations`, {
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(stuForbidden.status, 403);

      const otherOrgForbidden = await req(`/events/${createdEventId}/registrations`, {
        headers: { Authorization: `Bearer ${orgToken2}` },
      });
      assert.equal(otherOrgForbidden.status, 403);

      const ok = await req(`/events/${createdEventId}/registrations?search=Verification`, {
        headers: { Authorization: `Bearer ${orgToken1}` },
      });
      assert.equal(ok.status, 200);
      assert.equal(ok.data.summary.totalRegistrations, 1);
      assert.equal(ok.data.summary.availableSeats, 1);
      assert.equal(ok.data.registrations.length, 1);
    });

    await test('15. DELETE /api/registrations/:id cancels own registration & blocks others', async () => {
      const demoLogin = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'gandharvkrishna94@campuspulse.edu', password: 'Student@123' }),
      });
      const otherStudentToken = demoLogin.data.token;

      const forbiddenCancel = await req(`/registrations/${createdRegId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${otherStudentToken}` },
      });
      assert.equal(forbiddenCancel.status, 403);

      const okCancel = await req(`/registrations/${createdRegId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.equal(okCancel.status, 200);
      assert.equal(okCancel.data.registration.status, 'cancelled');
    });

    await test('16. Admin login & GET /api/admin/analytics + /api/admin/users succeed', async () => {
      const loginRes = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@campuspulse.edu', password: 'Admin@123' }),
      });
      assert.equal(loginRes.status, 200);
      assert.equal(loginRes.data.user.role, 'admin');
      const adminToken = loginRes.data.token;

      const analyticsRes = await req('/admin/analytics', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(analyticsRes.status, 200);
      assert.ok(analyticsRes.data.analytics.events.total >= 60);

      const usersRes = await req('/admin/users', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(usersRes.status, 200);
      assert.ok(usersRes.data.users.length >= 28);
    });

    console.log(`\nAll ${passed} integration test suites passed!\n`);
  } finally {
    // Cleanup temporary test documents
    if (createdIds.registrations.length) {
      await Registration.deleteMany({ _id: { $in: createdIds.registrations } });
    }
    if (createdIds.events.length) {
      await Event.deleteMany({ _id: { $in: createdIds.events } });
    }
    if (createdIds.users.length) {
      await Notification.deleteMany({ user: { $in: createdIds.users } });
      await User.deleteMany({ _id: { $in: createdIds.users } });
    }
    server.close();
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
