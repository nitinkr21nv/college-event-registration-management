const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const { AppError, validateObjectId, generateCertificateCode } = require('../utils/validators');
const { enrichEvents } = require('./eventController');

// GET /api/organizer/dashboard
const getOrganizerDashboard = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' && req.query.scope === 'all' ? {} : { organizer: req.user._id };
    const events = await Event.find(filter).sort({ date: 1 });
    const enriched = await enrichEvents(events, req.user._id);

    const now = new Date();
    const totalEvents = enriched.length;
    const upcomingEvents = enriched.filter(
      (e) => e.status !== 'cancelled' && new Date(e.date) >= now
    ).length;
    const completedEvents = enriched.filter(
      (e) => e.status === 'completed' || (e.status !== 'cancelled' && new Date(e.date) < now)
    ).length;
    const cancelledEvents = enriched.filter((e) => e.status === 'cancelled').length;

    const totalCapacity = enriched.reduce((sum, e) => sum + (e.maxCapacity || 0), 0);
    const totalRegistrations = enriched.reduce((sum, e) => sum + (e.registeredCount || 0), 0);
    const totalAttended = enriched.reduce((sum, e) => sum + (e.attendedCount || 0), 0);
    const availableSeats = enriched.reduce(
      (sum, e) => sum + (e.registrationStatus === 'open' ? e.availableSeats : 0),
      0
    );

    const seatUtilizationRate =
      totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 100) : 0;

    res.status(200).json({
      success: true,
      stats: {
        totalEvents,
        upcomingEvents,
        completedEvents,
        cancelledEvents,
        totalCapacity,
        totalRegistrations,
        totalAttended,
        availableSeats,
        seatUtilizationRate,
      },
      events: enriched,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/events/:id/registrations
const getEventRegistrations = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError(`Event not found with ID '${req.params.id}'.`, 404));
    }

    // Requirement 25: Organizers can manage only events they are authorized to manage
    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError(
          'Forbidden: You are only authorized to view attendees for events you manage.',
          403
        )
      );
    }

    const { search, status } = req.query;

    const allRegs = await Registration.find({ event: event._id })
      .populate('student', 'name username email department year studentId phone avatarColor')
      .sort({ registeredAt: -1 })
      .lean();

    const activeRegistrations = allRegs.filter(
      (r) => r.status === 'registered' || r.status === 'attended'
    ).length;
    const attendedCount = allRegs.filter((r) => r.status === 'attended').length;
    const cancelledCount = allRegs.filter((r) => r.status === 'cancelled').length;
    const availableSeats = Math.max(0, event.maxCapacity - activeRegistrations);

    const now = new Date();
    let registrationStatus = 'open';
    if (event.status === 'cancelled') registrationStatus = 'cancelled';
    else if (event.status === 'completed' || new Date(event.date) < now) registrationStatus = 'completed';
    else if (new Date(event.registrationDeadline) < now) registrationStatus = 'closed';
    else if (activeRegistrations >= event.maxCapacity) registrationStatus = 'full';

    let filtered = allRegs;
    if (status && status !== 'all') {
      filtered = filtered.filter((r) => r.status === status);
    } else if (!status) {
      // By default include all or active? Return all with clear status badges, or let search cover all
    }

    // Requirement 22: Search registered students by name or email
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.student &&
          (r.student.name.toLowerCase().includes(q) ||
            r.student.email.toLowerCase().includes(q) ||
            (r.student.username && r.student.username.toLowerCase().includes(q)) ||
            (r.student.studentId && r.student.studentId.toLowerCase().includes(q)) ||
            r.ticketCode.toLowerCase().includes(q))
      );
    }

    res.status(200).json({
      success: true,
      event: {
        _id: event._id,
        title: event.title,
        shortCode: event.shortCode,
        venue: event.venue,
        date: event.date,
        registrationDeadline: event.registrationDeadline,
        maxCapacity: event.maxCapacity,
        status: event.status,
      },
      summary: {
        totalRegistrations: activeRegistrations,
        allRecordsCount: allRegs.length,
        attendedCount,
        cancelledCount,
        maxCapacity: event.maxCapacity,
        availableSeats,
        registrationStatus,
      },
      count: filtered.length,
      registrations: filtered,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/events/:id/registrations/:regId/attendance
const updateAttendanceStatus = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');
    validateObjectId(req.params.regId, 'Registration');

    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError('Forbidden: You are not authorized to manage attendance for this event.', 403)
      );
    }

    const registration = await Registration.findOne({
      _id: req.params.regId,
      event: event._id,
    });
    if (!registration) {
      return next(new AppError('Registration not found for this event.', 404));
    }

    if (registration.status === 'cancelled') {
      return next(new AppError('Cannot check in a cancelled registration.', 400));
    }

    const { status } = req.body;
    if (!['registered', 'attended'].includes(status)) {
      return next(new AppError("Status must be 'registered' or 'attended'.", 400));
    }

    registration.status = status;
    if (status === 'attended') {
      registration.checkedInAt = new Date();
      if (!registration.certificateCode) {
        registration.certificateCode = generateCertificateCode(event.shortCode);
      }
      await Notification.create({
        user: registration.student,
        title: `Certificate Earned: ${event.title}`,
        message: `Your attendance was verified! You earned ${event.learningHours} learning hours and Certificate ${registration.certificateCode}.`,
        type: 'certificate',
        relatedEvent: event._id,
      });
    } else {
      registration.checkedInAt = null;
    }

    await registration.save();

    const populated = await Registration.findById(registration._id).populate(
      'student',
      'name username email department year studentId avatarColor'
    );

    res.status(200).json({
      success: true,
      message: `Attendee marked as ${status}.`,
      registration: populated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOrganizerDashboard,
  getEventRegistrations,
  updateAttendanceStatus,
};
