import mongoose from 'mongoose';

const ParticipantSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  subjectFilter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    default: null, // null means all subjects
  },
  totalSeconds: {
    type: Number,
    default: 0,
    min: 0,
  },
  rank: {
    type: Number,
    default: null,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const CompetitionSchema = new mongoose.Schema({
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    default: null, // null for public/friend competitions
  },
  title: {
    type: String,
    required: [true, 'Please provide a competition title'],
    maxlength: [100, 'Title cannot be more than 100 characters'],
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters'],
    default: '',
  },
  participants: [ParticipantSchema],
  startAt: {
    type: Date,
    required: true,
  },
  endAt: {
    type: Date,
    required: true,
  },
  metric: {
    type: String,
    enum: ['totalSeconds', 'sessionCount', 'dailyStreak'],
    default: 'totalSeconds',
  },
  status: {
    type: String,
    enum: ['scheduled', 'running', 'finished'],
    default: 'scheduled',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
CompetitionSchema.index({ groupId: 1, status: 1 });
CompetitionSchema.index({ 'participants.userId': 1 });
CompetitionSchema.index({ status: 1, startAt: 1 });
CompetitionSchema.index({ status: 1, endAt: 1 });

export default mongoose.models.Competition || mongoose.model('Competition', CompetitionSchema);

