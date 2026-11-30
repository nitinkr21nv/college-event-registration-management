const express = require('express');
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  cancelEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { registerForEvent } = require('../controllers/registrationController');
const {
  getEventRegistrations,
  updateAttendanceStatus,
} = require('../controllers/organizerController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

router.get('/', optionalAuth, getEvents);
router.post('/', protect, authorize('organizer', 'admin'), createEvent);

router.get('/:id', optionalAuth, getEventById);
router.put('/:id', protect, authorize('organizer', 'admin'), updateEvent);
router.patch('/:id/cancel', protect, authorize('organizer', 'admin'), cancelEvent);
router.delete('/:id', protect, authorize('organizer', 'admin'), deleteEvent);

// Student registration on an event
router.post('/:id/register', protect, authorize('student'), registerForEvent);

// Organizer dashboard attendee APIs for a specific event
router.get('/:id/registrations', protect, authorize('organizer', 'admin'), getEventRegistrations);
router.patch(
  '/:id/registrations/:regId/attendance',
  protect,
  authorize('organizer', 'admin'),
  updateAttendanceStatus
);

module.exports = router;
