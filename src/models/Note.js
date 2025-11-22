import mongoose from 'mongoose';

const NoteSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: String, // Format: 'YYYY-MM-DD'
    required: true,
  },
  content: {
    type: String,
    required: [true, 'Please provide note content'],
    maxlength: [10000, 'Note cannot be more than 10000 characters'],
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    default: null, // Optional tag to a subject
  },
  tags: [{
    type: String,
    maxlength: [50, 'Tag cannot be more than 50 characters'],
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Compound index for unique user-date combination
NoteSchema.index({ userId: 1, date: 1 }, { unique: true });
NoteSchema.index({ userId: 1, date: -1 });
NoteSchema.index({ userId: 1, subjectId: 1 });

export default mongoose.models.Note || mongoose.model('Note', NoteSchema);

