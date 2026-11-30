const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { AppError, validateObjectId } = require('../utils/validators');

// GET /api/admin/analytics
const getAdminAnalytics = async (req, res, next) => {
  try {
    const now = new Date();

    const [
      totalUsers,
      usersByRole,
      totalEvents,
      upcomingEvents,
      completedEvents,
      cancelledEvents,
      totalRegistrations,
      regByStatus,
      eventsByCategory,
      topEventsAgg,
      recentRegistrations,
    ] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Event.countDocuments(),
      Event.countDocuments({ date: { $gte: now }, status: { $ne: 'cancelled' } }),
      Event.countDocuments({ $or: [{ date: { $lt: now } }, { status: 'completed' }], status: { $ne: 'cancelled' } }),
      Event.countDocuments({ status: 'cancelled' }),
      Registration.countDocuments(),
      Registration.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Event.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, totalCapacity: { $sum: '$maxCapacity' } } },
        { $sort: { count: -1 } },
      ]),
      Registration.aggregate([
        { $match: { status: { $in: ['registered', 'attended'] } } },
        { $group: { _id: '$event', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'events',
            localField: '_id',
            foreignField: '_id',
            as: 'event',
          },
        },
        { $unwind: '$event' },
        {
          $project: {
            _id: '$event._id',
            title: '$event.title',
            category: '$event.category',
            maxCapacity: '$event.maxCapacity',
            date: '$event.date',
            registeredCount: '$count',
          },
        },
      ]),
      Registration.find()
        .populate('student', 'name email department avatarColor')
        .populate('event', 'title category venue date')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        users: {
          total: totalUsers,
          byRole: usersByRole.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {}),
        },
        events: {
          total: totalEvents,
          upcoming: upcomingEvents,
          completed: completedEvents,
          cancelled: cancelledEvents,
          byCategory: eventsByCategory.map((c) => ({
            category: c._id,
            count: c.count,
            totalCapacity: c.totalCapacity,
          })),
        },
        registrations: {
          total: totalRegistrations,
          byStatus: regByStatus.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {}),
        },
        topEvents: topEventsAgg,
        recentRegistrations,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const filter = {};
    if (role && role !== 'all') {
      filter.role = role;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { username: regex }, { department: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/role
const updateUserRole = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'User');
    const { role } = req.body;

    if (!['student', 'organizer', 'admin'].includes(role)) {
      return next(new AppError("Role must be 'student', 'organizer', or 'admin'.", 400));
    }

    if (req.params.id === req.user._id.toString() && role !== 'admin') {
      return next(new AppError('You cannot remove your own admin privileges.', 400));
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    res.status(200).json({
      success: true,
      message: `Updated ${user.name}'s role to ${role}.`,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminAnalytics,
  getUsers,
  updateUserRole,
};
