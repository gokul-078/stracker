import mongoose from "mongoose";

const TimerSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
      index: true,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    focusSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    breakSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
    timerMode: {
      type: String,
      enum: ["focus", "break"],
      default: "focus",
    },
    accumulatedSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    accumulatedFocusSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    accumulatedBreakSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    deviceId: {
      type: String,
      default: null,
    },
    lastHeartbeatAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
TimerSessionSchema.index({ userId: 1, isActive: 1 });
TimerSessionSchema.index({ userId: 1, subjectId: 1, startAt: -1 });
TimerSessionSchema.index({ userId: 1, taskId: 1, startAt: -1 });
TimerSessionSchema.index({ userId: 1, startAt: -1 });
TimerSessionSchema.index({ subjectId: 1, startAt: -1 });
TimerSessionSchema.index({ taskId: 1, startAt: -1 });

// Virtual for calculating duration on the fly
TimerSessionSchema.virtual("currentDuration").get(function () {
  if (this.endAt) {
    return this.durationSeconds;
  }
  if (this.isPaused) {
    return this.accumulatedSeconds;
  }
  const now = new Date();
  const elapsed = Math.floor((now - this.startAt) / 1000);
  return this.accumulatedSeconds + elapsed;
});

export default mongoose.models.TimerSession ||
  mongoose.model("TimerSession", TimerSessionSchema);
