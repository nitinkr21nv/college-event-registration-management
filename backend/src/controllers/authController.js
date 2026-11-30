const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const { AppError } = require('../utils/validators');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const getStudentStats = async (userId) => {
  const regs = await Registration.find({
    student: userId,
    status: { $in: ['registered', 'attended'] },
  }).populate('event', 'date learningHours status');

  const now = new Date();
  let registeredEvents = 0;
  let completedEvents = 0;
  let learningHours = 0;
  let certificates = 0;

  for (const reg of regs) {
    if (!reg.event) continue;
    const isPastOrCompleted =
      reg.status === 'attended' ||
      reg.event.status === 'completed' ||
      new Date(reg.event.date) < now;

    if (reg.status === 'registered' && !isPastOrCompleted && reg.event.status !== 'cancelled') {
      registeredEvents += 1;
    }
    if (reg.status === 'attended' || (reg.status === 'registered' && isPastOrCompleted && reg.event.status !== 'cancelled')) {
      completedEvents += 1;
      learningHours += reg.event.learningHours || 0;
    }
    if (reg.certificateCode) {
      certificates += 1;
    }
  }

  const unreadNotifications = await Notification.countDocuments({
    user: userId,
    isRead: false,
  });

  return {
    registeredEvents,
    completedEvents,
    learningHours: Math.round(learningHours * 10) / 10,
    certificates,
    unreadNotifications,
  };
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, username, email, password, department, year, studentId, phone } = req.body;

    if (!name || !email || !password) {
      return next(new AppError('Name, email, and password are required.', 400));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const derivedUsername = (
      username || normalizedEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '')
    ).toLowerCase();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: derivedUsername }],
    });
    if (existing) {
      const field = existing.email === normalizedEmail ? 'email' : 'username';
      return next(new AppError(`An account with that ${field} already exists.`, 409));
    }

    const palette = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4'];
    const avatarColor = palette[Math.floor(Math.random() * palette.length)];

    const user = await User.create({
      name: name.trim(),
      username: derivedUsername,
      email: normalizedEmail,
      password,
      role: 'student', // Public signup always creates a student account
      department: department || 'Computer Science & Engineering',
      year: year || '1st Year',
      studentId: studentId || `MOH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      phone: phone || '',
      avatarColor,
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to Mohandas Event System!',
      message: 'Your student account is ready. Browse upcoming workshops, hackathons, and cultural fests.',
      type: 'system',
    });

    const token = signToken(user._id);
    const stats = await getStudentStats(user._id);

    res.status(201).json({
      success: true,
      message: 'Student account registered successfully.',
      token,
      user: user.toSafeObject(),
      stats,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, username, identifier, password } = req.body;
    const loginId = (identifier || email || username || '').toLowerCase().trim();

    if (!loginId || !password) {
      return next(new AppError('Email/username and password are required.', 400));
    }

    const user = await User.findOne({
      $or: [{ email: loginId }, { username: loginId }],
    }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return next(new AppError('Invalid credentials. Please check your email and password.', 401));
    }

    const token = signToken(user._id);
    const stats = await getStudentStats(user._id);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toSafeObject(),
      stats,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const stats = await getStudentStats(req.user._id);
    res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
      stats,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'department', 'year', 'phone', 'bio', 'studentId'];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return next(new AppError('Both currentPassword and newPassword are required.', 400));
    }
    if (newPassword.length < 6) {
      return next(new AppError('New password must be at least 6 characters.', 400));
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getStudentStats,
};
