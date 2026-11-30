require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');
const Event = require('./models/Event');
const User = require('./models/User');
const { seedDatabase } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed rich sample dataset on first launch if database is empty
    const eventCount = await Event.countDocuments();
    if (eventCount === 0) {
      console.log('Database is empty — seeding initial dataset (60 events, users & registrations)...');
      await seedDatabase({ silent: false, skipConnect: true });
    } else {
      // Repair double-hashed seeded admin password if present from earlier seed
      const seededAdmin = await User.findOne({ email: 'admin@campuspulse.edu' }).select('+password');
      if (
        seededAdmin &&
        seededAdmin.createdAt &&
        seededAdmin.updatedAt &&
        seededAdmin.createdAt.getTime() === seededAdmin.updatedAt.getTime() &&
        !(await seededAdmin.matchPassword('Admin@123'))
      ) {
        seededAdmin.password = 'Admin@123';
        await seededAdmin.save();
        console.log('Repaired seeded admin credentials.');
      }
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
