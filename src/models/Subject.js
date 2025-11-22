import mongoose from "mongoose";

const SubjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Please provide a subject title"],
      maxlength: [100, "Title cannot be more than 100 characters"],
    },
    color: {
      type: String,
      default: "#3B82F6", // Default blue color
      match: [/^#[0-9A-F]{6}$/i, "Please provide a valid hex color"],
    },
    minimumGoalPerDay: {
      type: Number,
      default: 120, // 2 hours default
      min: [1, "Minimum goal must be at least 1 minute"],
      max: [1440, "Minimum goal cannot exceed 24 hours"],
    },
    icon: {
      type: String,
      default: "BookOpen", // Lucide icon name
    },
    description: {
      type: String,
      maxlength: [500, "Description cannot be more than 500 characters"],
      default: "",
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

// Index for faster user-based queries
SubjectSchema.index({ userId: 1 });
SubjectSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.Subject ||
  mongoose.model("Subject", SubjectSchema);
