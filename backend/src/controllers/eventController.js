const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const { AppError, validateObjectId } = require('../utils/validators');

const computeRegistrationStatus = (event, registeredCount, now = new Date()) => {
  if (event.status === 'cancelled') return 'cancelled';
  if (event.status === 'completed' || new Date(event.date) < now) return 'completed';
  if (new Date(event.registrationDeadline) < now) return 'closed';
  if (registeredCount >= event.maxCapacity) return 'full';
  return 'open';
};

const enrichEvents = async (events, userId = null) => {
  if (!events.length) return [];
  const eventIds = events.map((e) => e._id);
  const now = new Date();

  const countsAgg = await Registration.aggregate([
    {
      $match: {
        event: { $in: eventIds },
        status: { $in: ['registered', 'attended'] },
      },
    },
    {
      $group: {
        _id: '$event',
        activeCount: { $sum: 1 },
        attendedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'attended'] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = new Map();
  for (const row of countsAgg) {
    countMap.set(row._id.toString(), {
      activeCount: row.activeCount,
      attendedCount: row.attendedCount,
    });
  }

  let userRegMap = new Map();
  if (userId) {
    const userRegs = await Registration.find({
      event: { $in: eventIds },
      student: userId,
    }).lean();
    for (const reg of userRegs) {
      userRegMap.set(reg.event.toString(), {
        _id: reg._id,
        status: reg.status,
        ticketCode: reg.ticketCode,
        certificateCode: reg.certificateCode,
        registeredAt: reg.registeredAt,
      });
    }
  }

  return events.map((doc) => {
    const obj = doc.toObject ? doc.toObject() : { ...doc };
    const counts = countMap.get(obj._id.toString()) || { activeCount: 0, attendedCount: 0 };
    const registeredCount = counts.activeCount;
    const availableSeats = Math.max(0, obj.maxCapacity - registeredCount);
    const isFull = registeredCount >= obj.maxCapacity;
    const isPast = new Date(obj.date) < now || obj.status === 'completed';
    const isDeadlinePassed = new Date(obj.registrationDeadline) < now;
    const registrationStatus = computeRegistrationStatus(obj, registeredCount, now);
    const userReg = userRegMap.get(obj._id.toString()) || null;

    return {
      ...obj,
      registeredCount,
      attendedCount: counts.attendedCount,
      availableSeats,
      isFull,
      isPast,
      isDeadlinePassed,
      registrationStatus,
      isRegistered: Boolean(userReg && (userReg.status === 'registered' || userReg.status === 'attended')),
      userRegistration: userReg,
    };
  });
};

// GET /api/events
const getEvents = async (req, res, next) => {
  try {
    const {
      search,
      q,
      title,
      category,
      level,
      date,
      dateFrom,
      dateTo,
      timeframe = 'all',
      status,
      featured,
      availableOnly,
      organizer,
      sort = 'soonest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};
    const now = new Date();

    const searchText = (search || q || title || '').trim();
    if (searchText) {
      const regex = new RegExp(searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { subtitle: regex },
        { description: regex },
        { category: regex },
        { venue: regex },
        { organizerName: regex },
        { tags: regex },
      ];
    }

    if (category && category.toLowerCase() !== 'all') {
      const categories = category.split(',').map((c) => c.trim()).filter(Boolean);
      if (categories.length === 1) {
        filter.category = new RegExp(`^${categories[0]}$`, 'i');
      } else if (categories.length > 1) {
        filter.category = { $in: categories };
      }
    }

    if (level && level.toLowerCase() !== 'all') {
      filter.level = new RegExp(`^${level.trim()}$`, 'i');
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (organizer) {
      if (organizer === 'me' && req.user) {
        filter.organizer = req.user._id;
      } else {
        validateObjectId(organizer, 'Organizer');
        filter.organizer = organizer;
      }
    }

    // Date filtering
    if (date) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return next(new AppError(`Invalid date filter: '${date}'. Use YYYY-MM-DD format.`, 400));
      }
      const startOfDay = new Date(parsed);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(parsed);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    } else if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) {
        const dFrom = new Date(dateFrom);
        if (Number.isNaN(dFrom.getTime())) return next(new AppError('Invalid dateFrom value.', 400));
        filter.date.$gte = dFrom;
      }
      if (dateTo) {
        const dTo = new Date(dateTo);
        if (Number.isNaN(dTo.getTime())) return next(new AppError('Invalid dateTo value.', 400));
        dTo.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = dTo;
      }
    }

    // Timeframe & status filters
    if (status && status !== 'all') {
      if (status === 'upcoming') {
        filter.status = 'upcoming';
        filter.date = { ...(filter.date || {}), $gte: now };
      } else if (status === 'past' || status === 'completed') {
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ status: 'completed' }, { date: { $lt: now } }] },
          { status: { $ne: 'cancelled' } },
        ];
      } else {
        filter.status = status;
      }
    } else if (timeframe === 'upcoming') {
      filter.status = { $ne: 'cancelled' };
      filter.date = { ...(filter.date || {}), $gte: now };
    } else if (timeframe === 'past') {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ status: 'completed' }, { date: { $lt: now } }] },
      ];
    }

    let sortObj = { date: 1 };
    if (sort === 'latest' || sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'date_desc') sortObj = { date: -1 };
    else if (sort === 'rating') sortObj = { rating: -1, date: 1 };
    else if (sort === 'capacity') sortObj = { maxCapacity: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 12));

    // Fetch matching events, enrich with registration counts
    const allMatched = await Event.find(filter).sort(sortObj).populate('organizer', 'name email department');
    let enriched = await enrichEvents(allMatched, req.user?._id);

    if (availableOnly === 'true') {
      enriched = enriched.filter((ev) => ev.registrationStatus === 'open');
    }

    if (sort === 'popular') {
      enriched.sort((a, b) => b.registeredCount - a.registeredCount);
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const startIdx = (pageNum - 1) * limitNum;
    const paginated = enriched.slice(startIdx, startIdx + limitNum);

    // Overall summary counts across DB for filter pills
    const [totalAll, upcomingAll, pastAll, cancelledAll, categoryStats] = await Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ date: { $gte: now }, status: { $ne: 'cancelled' } }),
      Event.countDocuments({ $or: [{ date: { $lt: now } }, { status: 'completed' }] }),
      Event.countDocuments({ status: 'cancelled' }),
      Event.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ]);

    res.status(200).json({
      success: true,
      count: paginated.length,
      total,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
      summary: {
        totalAll,
        upcomingAll,
        pastAll,
        cancelledAll,
        categories: categoryStats.map((c) => ({ category: c._id, count: c.count })),
      },
      events: paginated,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/events/:id
const getEventById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');
    const event = await Event.findById(req.params.id).populate('organizer', 'name email department bio');

    if (!event) {
      return next(new AppError(`Event not found with ID '${req.params.id}'.`, 404));
    }

    const [enriched] = await enrichEvents([event], req.user?._id);

    const reviews = await Registration.find({
      event: event._id,
      feedbackRating: { $ne: null },
    })
      .populate('student', 'name department avatarColor')
      .select('feedbackRating feedbackComment updatedAt student')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      event: {
        ...enriched,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/events
const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      subtitle,
      description,
      category,
      level,
      venue,
      date,
      startTime,
      endTime,
      registrationDeadline,
      maxCapacity,
      capacity,
      learningHours,
      tags,
      isFeatured,
      prerequisites,
      agenda,
      organizerName,
      badgeColor,
    } = req.body;

    const resolvedCapacity = maxCapacity ?? capacity;

    if (!title || !description || !venue || !date || !registrationDeadline || resolvedCapacity === undefined) {
      return next(
        new AppError(
          'Missing required fields: title, description, venue, date, registrationDeadline, and maxCapacity are required.',
          400
        )
      );
    }

    const eventDate = new Date(date);
    const deadlineDate = new Date(registrationDeadline);
    const now = new Date();

    if (Number.isNaN(eventDate.getTime())) {
      return next(new AppError('Invalid event date format.', 400));
    }
    if (Number.isNaN(deadlineDate.getTime())) {
      return next(new AppError('Invalid registration deadline date format.', 400));
    }
    if (eventDate <= now) {
      return next(new AppError('Event date must be in the future.', 400));
    }
    if (deadlineDate > eventDate) {
      return next(new AppError('Registration deadline cannot be after the event date.', 400));
    }

    const numericCapacity = Number(resolvedCapacity);
    if (!Number.isInteger(numericCapacity) || numericCapacity < 1) {
      return next(new AppError('Maximum capacity must be a positive integer of at least 1.', 400));
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
      ? tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    const categoryColors = {
      Technology: '#2563EB',
      Cultural: '#7C3AED',
      Sports: '#059669',
      Workshop: '#D97706',
      Seminar: '#0891B2',
      Hackathon: '#DC2626',
      Arts: '#DB2777',
      Career: '#4F46E5',
    };

    const resolvedCategory = category || 'Technology';

    const event = await Event.create({
      title: title.trim(),
      subtitle: subtitle ? subtitle.trim() : '',
      description: description.trim(),
      category: resolvedCategory,
      level: level || 'All Levels',
      venue: venue.trim(),
      date: eventDate,
      startTime: startTime || '10:00 AM',
      endTime: endTime || '04:00 PM',
      registrationDeadline: deadlineDate,
      maxCapacity: numericCapacity,
      learningHours: learningHours ? Number(learningHours) : 4,
      tags: parsedTags,
      isFeatured: Boolean(isFeatured),
      prerequisites: prerequisites || 'Open to all enrolled college students',
      agenda: Array.isArray(agenda) ? agenda : [],
      organizer: req.user._id,
      organizerName: organizerName || req.user.name,
      badgeColor: badgeColor || categoryColors[resolvedCategory] || '#2563EB',
      status: 'upcoming',
    });

    const [enriched] = await enrichEvents([event], req.user._id);

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event: enriched,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/events/:id
const updateEvent = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError(`Event not found with ID '${req.params.id}'.`, 404));
    }

    // Ownership check: organizers can only manage events they created; admins can manage all
    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError('Forbidden: You are only authorized to update events that you created.', 403)
      );
    }

    const previousStatus = event.status;
    const updatableFields = [
      'title',
      'subtitle',
      'description',
      'category',
      'level',
      'venue',
      'date',
      'startTime',
      'endTime',
      'registrationDeadline',
      'learningHours',
      'isFeatured',
      'status',
      'prerequisites',
      'agenda',
      'organizerName',
      'badgeColor',
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    }

    if (req.body.tags !== undefined) {
      event.tags = Array.isArray(req.body.tags)
        ? req.body.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    const newCapacity = req.body.maxCapacity ?? req.body.capacity;
    if (newCapacity !== undefined) {
      const numericCap = Number(newCapacity);
      if (!Number.isInteger(numericCap) || numericCap < 1) {
        return next(new AppError('Maximum capacity must be a positive integer of at least 1.', 400));
      }
      const activeCount = await Registration.countDocuments({
        event: event._id,
        status: { $in: ['registered', 'attended'] },
      });
      if (numericCap < activeCount) {
        return next(
          new AppError(
            `Cannot reduce maximum capacity to ${numericCap} because ${activeCount} students are already registered.`,
            400
          )
        );
      }
      event.maxCapacity = numericCap;
    }

    const eventDate = new Date(event.date);
    const deadlineDate = new Date(event.registrationDeadline);
    if (Number.isNaN(eventDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
      return next(new AppError('Invalid event date or registration deadline.', 400));
    }
    if (deadlineDate > eventDate) {
      return next(new AppError('Registration deadline cannot be after the event date.', 400));
    }

    await event.save();

    // Notify registered students if event was cancelled or updated meaningfully
    if (previousStatus !== 'cancelled' && event.status === 'cancelled') {
      const activeRegs = await Registration.find({
        event: event._id,
        status: 'registered',
      }).select('student');
      if (activeRegs.length) {
        await Notification.insertMany(
          activeRegs.map((r) => ({
            user: r.student,
            title: `Event Cancelled: ${event.title}`,
            message: `Unfortunately, "${event.title}" scheduled at ${event.venue} has been cancelled by the organizer.`,
            type: 'cancellation',
            relatedEvent: event._id,
          }))
        );
      }
    }

    const [enriched] = await enrichEvents([event], req.user._id);

    res.status(200).json({
      success: true,
      message: event.status === 'cancelled' ? 'Event cancelled successfully.' : 'Event updated successfully.',
      event: enriched,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/events/:id/cancel
const cancelEvent = async (req, res, next) => {
  req.body = { ...req.body, status: 'cancelled' };
  return updateEvent(req, res, next);
};

// DELETE /api/events/:id
const deleteEvent = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'Event');
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError(`Event not found with ID '${req.params.id}'.`, 404));
    }

    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user._id.toString()) {
      return next(
        new AppError('Forbidden: You are only authorized to delete events that you created.', 403)
      );
    }

    const regCount = await Registration.countDocuments({ event: event._id });
    if (regCount > 0 && req.query.hard !== 'true') {
      event.status = 'cancelled';
      await event.save();
      return res.status(200).json({
        success: true,
        message: 'Event has existing registrations and was marked as cancelled.',
        event,
      });
    }

    await Registration.deleteMany({ event: event._id });
    await Notification.deleteMany({ relatedEvent: event._id });
    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event deleted permanently.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  cancelEvent,
  deleteEvent,
  enrichEvents,
  computeRegistrationStatus,
};
