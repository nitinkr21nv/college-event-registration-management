const express = require('express');
const router = express.Router();
const {
  getMyRegistrations,
  cancelRegistration,
  submitFeedback,
} = require('../controllers/registrationController');
const { protect } = require('../middleware/auth');

router.get('/my', protect, getMyRegistrations);
router.delete('/:id', protect, cancelRegistration);
router.post('/:id/feedback', protect, submitFeedback);

module.exports = router;
