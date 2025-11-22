import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String, // Format: "HH:MM" (e.g., "14:30")
      default: null,
    },
    studyGoalMinutes: {
      type: Number,
      required: true,
      min: 1,
      default: 60, // 1 hour default
    },
    defaultFocusMinutes: {
      type: Number,
      required: true,
      min: 1,
      default: 25, // Pomodoro default - timer counts down from this
    },
    defaultBreakMinutes: {
      type: Number,
      required: true,
      min: 1,
      default: 5, // Pomodoro default - timer counts down from this and auto-switches to focus when done
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    totalFocusSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalBreakSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
taskSchema.index({ userId: 1, subjectId: 1, date: -1 });
taskSchema.index({ userId: 1, status: 1, date: -1 });

// Virtual for total study time
taskSchema.virtual("totalStudySeconds").get(function () {
  return this.totalFocusSeconds + this.totalBreakSeconds;
});

// Virtual for progress percentage (based on total study time)
taskSchema.virtual("progressPercentage").get(function () {
  const goalSeconds = this.studyGoalMinutes * 60;
  const totalSeconds = this.totalFocusSeconds + this.totalBreakSeconds;
  return goalSeconds > 0
    ? Math.min((totalSeconds / goalSeconds) * 100, 100)
    : 0;
});

// Virtual for focus progress percentage (based on focus time only)
taskSchema.virtual("focusProgressPercentage").get(function () {
  const focusGoalSeconds = this.defaultFocusMinutes * 60;
  return focusGoalSeconds > 0
    ? Math.min((this.totalFocusSeconds / focusGoalSeconds) * 100, 100)
    : 0;
});

// Virtual for remaining time
taskSchema.virtual("remainingSeconds").get(function () {
  const goalSeconds = this.studyGoalMinutes * 60;
  const totalSeconds = this.totalFocusSeconds + this.totalBreakSeconds;
  return Math.max(goalSeconds - totalSeconds, 0);
});

// Ensure virtuals are included in JSON
taskSchema.set("toJSON", { virtuals: true });
taskSchema.set("toObject", { virtuals: true });

// Auto-update status based on focus time goal (not total time)
taskSchema.pre("save", function (next) {
  // Task is completed when focus time goal is reached, regardless of break time
  const focusGoalSeconds = this.defaultFocusMinutes * 60;
  if (
    this.totalFocusSeconds >= focusGoalSeconds &&
    this.status !== "completed" &&
    this.status !== "cancelled"
  ) {
    this.status = "completed";
    this.completedAt = new Date();
  }
  next();
});

const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

export default Task;
