import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Task from "@/models/Task";
import Subject from "@/models/Subject";
import { requireAuth } from "@/lib/session";

// GET /api/subjects/[id]/tasks - Get all tasks for a subject
export async function GET(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;

    // Verify subject belongs to user
    const subject = await Subject.findOne({ _id: id, userId: user.id });
    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    // Get all tasks for this subject
    const tasks = await Task.find({
      userId: user.id,
      subjectId: id,
    }).sort({ date: -1, createdAt: -1 });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("Get tasks error:", error);
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

// POST /api/subjects/[id]/tasks - Create a new task
export async function POST(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;
    const body = await request.json();

    // Verify subject belongs to user
    const subject = await Subject.findOne({ _id: id, userId: user.id });
    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    // Validate required fields
    const {
      title,
      description,
      date,
      studyGoalMinutes,
      defaultFocusMinutes,
      defaultBreakMinutes,
    } = body;

    if (!title || !date || !studyGoalMinutes) {
      return NextResponse.json(
        { error: "Title, date, and study goal are required" },
        { status: 400 }
      );
    }

    // Create task
    const task = await Task.create({
      userId: user.id,
      subjectId: id,
      title,
      description: description || "",
      date: new Date(date),
      studyGoalMinutes: parseInt(studyGoalMinutes),
      defaultFocusMinutes: parseInt(defaultFocusMinutes) || 25,
      defaultBreakMinutes: parseInt(defaultBreakMinutes) || 5,
      status: "pending",
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Create task error:", error);
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    );
  }
}
