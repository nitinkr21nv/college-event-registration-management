const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const {
  AppError,
  validateObjectId,
  generateTicketCode,
  generateCertificateCode,
} = require('../utils/validators');
const { getStudentStats } = require('./authController');

// POST /api/events/:id/register
const registerForEvent = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');

    if (req.user.role !== 'student') {
      return next(
        new AppError(
          `Only student accounts can register for events. Current role is '${req.user.role}'.`,
          403
        )
      );
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError(`Event not found with ID '${req.params.id}'.`, 404));
    }

    const now = new Date();

    if (event.status === 'cancelled') {
      return next(new AppError('Registration failed: This event has been cancelled.', 400));
    }

    if (event.status === 'completed' || new Date(event.date) <= now) {
      return next(
        new AppError('Registration failed: You can only register for upcoming events.', 400)
      );
    }

    if (now > new Date(event.registrationDeadline)) {
      return next(
        new AppError(
          `Registration failed: The registration deadline (${new Date(
            event.registrationDeadline
          ).toLocaleDateString()}) has passed.`,
          400
        )
      );
    }

    // Check duplicate active registration
    const existing = await Registration.findOne({
      event: event._id,
      student: req.user._id,
    });

    if (existing && (existing.status === 'registered' || existing.status === 'attended')) {
      return next(
        new AppError('Duplicate registration: You are already registered for this event.', 409)
      );
    }

    // Check capacity
    const activeCount = await Registration.countDocuments({
      event: event._id,
      status: { $in: ['registered', 'attended'] },
    });

    if (activeCount >= event.maxCapacity) {
      return next(
        new AppError(
          `Event is full (${activeCount}/${event.maxCapacity} seats occupied). No seats remaining.`,
          400
        )
      );
    }

    let registration;
    if (existing && existing.status === 'cancelled') {
      existing.status = 'registered';
      existing.registeredAt = now;
      existing.cancelledAt = null;
      existing.ticketCode = generateTicketCode(event.shortCode);
      existing.notes = req.body.notes || '';
      registration = await existing.save();
    } else {
      registration = await Registration.create({
        event: event._id,
        student: req.user._id,
        status: 'registered',
        ticketCode: generateTicketCode(event.shortCode),
        registeredAt: now,
        notes: req.body.notes || '',
      });
    }

    await Notification.create({
      user: req.user._id,
      title: `Registration Confirmed: ${event.title}`,
      message: `Your seat is confirmed at ${event.venue} on ${new Date(
        event.date
      ).toLocaleDateString()}. Ticket ID: ${registration.ticketCode}`,
      type: 'registration',
      relatedEvent: event._id,
    });

    const populated = await Registration.findById(registration._id).populate(
      'event',
      'title shortCode category level venue date startTime endTime registrationDeadline maxCapacity learningHours organizerName status badgeColor'
    );

    res.status(201).json({
      success: true,
      message: 'Successfully registered for the event!',
      registration: populated,
      availableSeats: Math.max(0, event.maxCapacity - (activeCount + 1)),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/registrations/my
const getMyRegistrations = async (req, res, next) => {
  try {
    const { status, timeframe, search } = req.query;
    const query = { student: req.user._id };

    if (status && status !== 'all') {
      query.status = status;
    }

    let registrations = await Registration.find(query)
      .populate({
        path: 'event',
        select:
          'title shortCode subtitle category level venue date startTime endTime registrationDeadline maxCapacity learningHours rating tags organizerName status badgeColor',
      })
      .sort({ registeredAt: -1 })
      .lean();

    const now = new Date();

    if (timeframe === 'upcoming') {
      registrations = registrations.filter(
        (r) => r.event && new Date(r.event.date) >= now && r.event.status !== 'cancelled' && r.status !== 'cancelled'
      );
    } else if (timeframe === 'past') {
      registrations = registrations.filter(
        (r) => r.event && (new Date(r.event.date) < now || r.event.status === 'completed' || r.status === 'attended')
      );
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      registrations = registrations.filter(
        (r) =>
          r.event &&
          (r.event.title.toLowerCase().includes(q) ||
            r.event.category.toLowerCase().includes(q) ||
            r.event.venue.toLowerCase().includes(q) ||
            r.ticketCode.toLowerCase().includes(q))
      );
    }

    const stats = await getStudentStats(req.user._id);

    res.status(200).json({
      success: true,
      count: registrations.length,
      stats,
      registrations,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/registrations/:id
const cancelRegistration = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Registration');
    const registration = await Registration.findById(req.params.id).populate('event');

    if (!registration) {
      return next(new AppError(`Registration not found with ID '${req.params.id}'.`, 404));
    }

    // Students can only cancel their own registrations
    if (
      req.user.role !== 'admin' &&
      registration.student.toString() !== req.user._id.toString()
    ) {
      return next(
        new AppError('Forbidden: You can only view or cancel your own registrations.', 403)
      );
    }

    if (registration.status === 'cancelled') {
      return next(new AppError('This registration has already been cancelled.', 400));
    }

    if (registration.status === 'attended') {
      return next(
        new AppError('Cannot cancel registration after attendance has been recorded.', 400)
      );
    }

    const now = new Date();
    if (
      registration.event &&
      new Date(registration.event.date) <= now &&
      registration.event.status !== 'cancelled'
    ) {
      return next(
        new AppError(
          'Cancellation is not permitted once the event has started or concluded.',
          400
        )
      );
    }

    registration.status = 'cancelled';
    registration.cancelledAt = now;
    await registration.save();

    if (registration.event) {
      await Notification.create({
        user: registration.student,
        title: `Registration Cancelled: ${registration.event.title}`,
        message: `Your registration (Ticket ${registration.ticketCode}) has been cancelled and your seat has been released.`,
        type: 'cancellation',
        relatedEvent: registration.event._id,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully.',
      registration,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/registrations/:id/feedback
const submitFeedback = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Registration');
    const { rating, comment } = req.body;

    const registration = await Registration.findById(req.params.id).populate('event');
    if (!registration) {
      return next(new AppError('Registration not found.', 404));
    }

    if (registration.student.toString() !== req.user._id.toString()) {
      return next(new AppError('Forbidden: You can only review your own registrations.', 403));
    }

    if (registration.status === 'cancelled') {
      return next(new AppError('Cancelled registrations cannot submit event feedback.', 400));
    }

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return next(new AppError('Rating must be a number between 1 and 5.', 400));
    }

    registration.feedbackRating = numRating;
    registration.feedbackComment = (comment || '').trim();
    if (!registration.certificateCode && registration.status === 'attended') {
      registration.certificateCode = generateCertificateCode(registration.event?.shortCode);
    }
    await registration.save();

    // Update event's average rating
    if (registration.event) {
      const agg = await Registration.aggregate([
        { $match: { event: registration.event._id, feedbackRating: { $ne: null } } },
        { $group: { _id: '$event', avg: { $avg: '$feedbackRating' } } },
      ]);
      if (agg.length) {
        await Event.findByIdAndUpdate(registration.event._id, {
          rating: Math.round(agg[0].avg * 10) / 10,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Thank you for your feedback!',
      registration,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
  submitFeedback,
};
