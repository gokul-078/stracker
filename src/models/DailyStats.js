import mongoose from 'mongoose';

const SubjectTotalSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true,
  },
  totalSeconds: {
    type: Number,
    default: 0,
    min: 0,
  },
  sessionCount: {
    type: Number,
    default: 0,
    min: 0,
  },
}, { _id: false });

const DailyStatsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: String, // Format: 'YYYY-MM-DD'
    required: true,
  },
  subjectTotals: [SubjectTotalSchema],
  dayTotalSeconds: {
    type: Number,
    default: 0,
    min: 0,
  },
  totalSessions: {
    type: Number,
    default: 0,
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Compound index for unique user-date combination
DailyStatsSchema.index({ userId: 1, date: 1 }, { unique: true });
DailyStatsSchema.index({ userId: 1, date: -1 });

export default mongoose.models.DailyStats || mongoose.model('DailyStats', DailyStatsSchema);

