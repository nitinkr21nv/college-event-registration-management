require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');
const Event = require('./models/Event');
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
