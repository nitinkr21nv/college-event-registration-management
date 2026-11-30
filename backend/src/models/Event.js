const mongoose = require('mongoose');

const CATEGORIES = [
  'Technology',
  'Cultural',
  'Sports',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Arts',
  'Career',
];

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters'],
      maxlength: [140, 'Event title cannot exceed 140 characters'],
    },
    shortCode: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 4,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [220, 'Subtitle cannot exceed 220 characters'],
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
    },
    level: {
      type: String,
      enum: {
        values: LEVELS,
        message: `Level must be one of: ${LEVELS.join(', ')}`,
      },
      default: 'All Levels',
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      trim: true,
      default: '10:00 AM',
    },
    endTime: {
      type: String,
      trim: true,
      default: '04:00 PM',
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Maximum capacity must be at least 1'],
      max: [10000, 'Maximum capacity cannot exceed 10,000'],
    },
    learningHours: {
      type: Number,
      default: 4,
      min: [0.5, 'Learning hours must be at least 0.5'],
      max: [100, 'Learning hours cannot exceed 100'],
    },
    tags: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 1,
      max: 5,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'completed', 'cancelled'],
        message: 'Status must be upcoming, completed, or cancelled',
      },
      default: 'upcoming',
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Event organizer is required'],
    },
    organizerName: {
      type: String,
      required: [true, 'Organizer display name is required'],
      trim: true,
    },
    badgeColor: {
      type: String,
      default: '#2563EB',
    },
    prerequisites: {
      type: String,
      trim: true,
      default: 'Open to all enrolled college students',
    },
    agenda: [
      {
        time: { type: String, trim: true },
        topic: { type: String, trim: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

eventSchema.pre('save', function (next) {
  if (!this.shortCode && this.title) {
    const words = this.title.trim().split(/\s+/);
    this.shortCode =
      words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : this.title.slice(0, 2).toUpperCase();
  }
  if (!this.subtitle && this.description) {
    this.subtitle = this.description.slice(0, 120) + (this.description.length > 120 ? '...' : '');
  }
  next();
});

eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text', tags: 'text' });

module.exports = mongoose.model('Event', eventSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.LEVELS = LEVELS;
