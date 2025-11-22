import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import TimerSession from "@/models/TimerSession";
import Subject from "@/models/Subject";
import { requireAuth } from "@/lib/session";

export async function POST(request) {
  try {
    const user = await requireAuth();
    const { subjectId, taskId, deviceId } = await request.json();

    if (!subjectId) {
      return NextResponse.json(
        { error: "Subject ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify subject exists and belongs to user
    const subject = await Subject.findOne({
      _id: subjectId,
      userId: user.id,
    });

    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    // Check if there's already an active timer
    const query = {
      userId: user.id,
      isActive: true,
    };

    // If taskId is provided, check for task-specific timer
    if (taskId) {
      query.taskId = taskId;
    } else {
      query.subjectId = subjectId;
    }

    const existingTimer = await TimerSession.findOne(query);

    if (existingTimer) {
      return NextResponse.json(
        {
          error: "Timer already running",
          timer: existingTimer,
        },
        { status: 409 }
      );
    }

    // Create new timer session
    const timer = await TimerSession.create({
      userId: user.id,
      subjectId,
      taskId: taskId || null,
      timerMode: "focus",
      startAt: new Date(),
      isActive: true,
      isPaused: false,
      accumulatedSeconds: 0,
      accumulatedFocusSeconds: 0,
      accumulatedBreakSeconds: 0,
      focusSeconds: 0,
      breakSeconds: 0,
      deviceId: deviceId || null,
      lastHeartbeatAt: new Date(),
    });

    return NextResponse.json(
      {
        timer,
        message: "Timer started successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Start timer error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start timer" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
