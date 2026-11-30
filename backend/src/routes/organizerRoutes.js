const express = require('express');
const router = express.Router();
const { getOrganizerDashboard } = require('../controllers/organizerController');
const { protect, authorize } = require('../middleware/auth');

router.get('/dashboard', protect, authorize('organizer', 'admin'), getOrganizerDashboard);

module.exports = router;
