import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import TimerSession from "@/models/TimerSession";
import Task from "@/models/Task";
import { requireAuth } from "@/lib/session";

// POST /api/timers/toggle-mode - Toggle between focus and break mode
export async function POST(request) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { timerId, pauseAfterSwitch } = await request.json();

    if (!timerId) {
      return NextResponse.json(
        { error: "Timer ID is required" },
        { status: 400 }
      );
    }

    // Find the active timer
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

    const now = new Date();

    // If timer is not paused, calculate elapsed time in current mode
    if (!timer.isPaused) {
      const elapsed = Math.floor((now - new Date(timer.startAt)) / 1000);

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

      // Update total accumulated seconds
      timer.accumulatedSeconds =
        timer.accumulatedFocusSeconds + timer.accumulatedBreakSeconds;
    }

    // Toggle the mode
    timer.timerMode = timer.timerMode === "focus" ? "break" : "focus";

    // Reset startAt to now for the new mode (only if not pausing)
    timer.startAt = now;

    // If pauseAfterSwitch is true, pause the timer after switching
    if (pauseAfterSwitch) {
      timer.isPaused = true;
    }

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

    // Populate subject data for response
    await timer.populate("subjectId");
    if (timer.taskId) {
      await timer.populate("taskId");
    }

    return NextResponse.json({
      timer: {
        _id: timer._id,
        subjectId: timer.subjectId?._id,
        taskId: timer.taskId?._id,
        startAt: timer.startAt,
        isActive: timer.isActive,
        isPaused: timer.isPaused,
        timerMode: timer.timerMode,
        accumulatedSeconds: timer.accumulatedSeconds,
        accumulatedFocusSeconds: timer.accumulatedFocusSeconds,
        accumulatedBreakSeconds: timer.accumulatedBreakSeconds,
        focusSeconds: timer.focusSeconds,
        breakSeconds: timer.breakSeconds,
        subject: timer.subjectId
          ? {
              _id: timer.subjectId._id,
              title: timer.subjectId.title,
              color: timer.subjectId.color,
              icon: timer.subjectId.icon,
            }
          : null,
        task: timer.taskId
          ? {
              _id: timer.taskId._id,
              title: timer.taskId.title,
              studyGoalMinutes: timer.taskId.studyGoalMinutes,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Toggle mode error:", error);
    return NextResponse.json(
      { error: "Failed to toggle timer mode" },
      { status: 500 }
    );
  }
}
