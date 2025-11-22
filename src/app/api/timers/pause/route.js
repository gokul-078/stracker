import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import TimerSession from "@/models/TimerSession";
import Task from "@/models/Task";
import { requireAuth } from "@/lib/session";

export async function POST(request) {
  try {
    const user = await requireAuth();
    const { timerId } = await request.json();

    if (!timerId) {
      return NextResponse.json(
        { error: "Timer ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const timer = await TimerSession.findOne({
      _id: timerId,
      userId: user.id,
      isActive: true,
    });

    if (!timer) {
      return NextResponse.json(
        { error: "Active timer not found" },
        { status: 404 }
      );
    }

    if (timer.isPaused) {
      return NextResponse.json(
        { error: "Timer is already paused" },
        { status: 400 }
      );
    }

    // Calculate elapsed time since start or last resume
    const now = new Date();
    const elapsed = Math.floor((now - timer.startAt) / 1000);

    // Update accumulated seconds
    timer.accumulatedSeconds += elapsed;

    // Update accumulated time for current mode
    if (timer.timerMode === "focus") {
      timer.accumulatedFocusSeconds =
        (timer.accumulatedFocusSeconds || 0) + elapsed;
      timer.focusSeconds = timer.accumulatedFocusSeconds;
    } else {
      timer.accumulatedBreakSeconds =
        (timer.accumulatedBreakSeconds || 0) + elapsed;
      timer.breakSeconds = timer.accumulatedBreakSeconds;
    }

    timer.isPaused = true;
    timer.startAt = now; // Reset startAt for when we resume
    timer.lastHeartbeatAt = now;

    await timer.save();

    // Check if task should be auto-completed (focus time goal reached)
    if (timer.taskId) {
      const task = await Task.findById(timer.taskId);
      if (task) {
        const focusGoalSeconds = task.defaultFocusMinutes * 60;
        const currentFocusSeconds =
          (task.totalFocusSeconds || 0) + timer.accumulatedFocusSeconds;

        // Auto-complete if focus goal is reached
        if (
          currentFocusSeconds >= focusGoalSeconds &&
          task.status !== "completed" &&
          task.status !== "cancelled"
        ) {
          task.status = "completed";
          task.completedAt = new Date();
          await task.save();
        }
      }
    }

    return NextResponse.json({
      timer,
      message: "Timer paused successfully",
    });
  } catch (error) {
    console.error("Pause timer error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to pause timer" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
