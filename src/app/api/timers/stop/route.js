import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import TimerSession from "@/models/TimerSession";
import DailyStats from "@/models/DailyStats";
import Task from "@/models/Task";
import { requireAuth } from "@/lib/session";
import { format } from "date-fns";

export async function POST(request) {
  try {
    const user = await requireAuth();
    const { timerId, endAt } = await request.json();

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

    const now = endAt ? new Date(endAt) : new Date();

    // Calculate final duration
    let finalFocusSeconds = timer.accumulatedFocusSeconds || 0;
    let finalBreakSeconds = timer.accumulatedBreakSeconds || 0;

    if (!timer.isPaused) {
      // Add time since last start/resume
      const elapsed = Math.floor((now - timer.startAt) / 1000);

      // Add to appropriate mode counter
      if (timer.timerMode === "focus") {
        finalFocusSeconds += elapsed;
      } else {
        finalBreakSeconds += elapsed;
      }
    }

    const finalDuration = finalFocusSeconds + finalBreakSeconds;

    // Validate duration (anti-cheat: max 24 hours per session)
    if (finalDuration > 86400) {
      return NextResponse.json(
        { error: "Invalid session duration" },
        { status: 400 }
      );
    }

    // Update timer session
    timer.endAt = now;
    timer.durationSeconds = finalDuration;
    timer.focusSeconds = finalFocusSeconds;
    timer.breakSeconds = finalBreakSeconds;
    timer.isActive = false;
    timer.isPaused = false;

    await timer.save();

    // Update task if this was a task timer
    if (timer.taskId) {
      const task = await Task.findById(timer.taskId);
      if (task) {
        // Add the time from this session to the task totals
        task.totalFocusSeconds =
          (task.totalFocusSeconds || 0) + finalFocusSeconds;
        task.totalBreakSeconds =
          (task.totalBreakSeconds || 0) + finalBreakSeconds;

        // Update status to in-progress if it was pending
        if (task.status === "pending") {
          task.status = "in-progress";
        }

        // Task is completed when focus time goal is reached (not total time)
        // The pre-save hook in Task model will handle this automatically
        await task.save();
      }
    }

    // Update daily stats
    const today = format(now, "yyyy-MM-dd");

    let dailyStats = await DailyStats.findOne({
      userId: user.id,
      date: today,
    });

    if (!dailyStats) {
      dailyStats = await DailyStats.create({
        userId: user.id,
        date: today,
        subjectTotals: [],
        dayTotalSeconds: 0,
        totalSessions: 0,
      });
    }

    // Update subject totals
    const subjectIndex = dailyStats.subjectTotals.findIndex(
      (st) => st.subjectId.toString() === timer.subjectId.toString()
    );

    if (subjectIndex >= 0) {
      dailyStats.subjectTotals[subjectIndex].totalSeconds += finalDuration;
      dailyStats.subjectTotals[subjectIndex].sessionCount += 1;
    } else {
      dailyStats.subjectTotals.push({
        subjectId: timer.subjectId,
        totalSeconds: finalDuration,
        sessionCount: 1,
      });
    }

    dailyStats.dayTotalSeconds += finalDuration;
    dailyStats.totalSessions += 1;

    await dailyStats.save();

    return NextResponse.json({
      timer,
      dailyStats,
      message: "Timer stopped successfully",
    });
  } catch (error) {
    console.error("Stop timer error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to stop timer" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
