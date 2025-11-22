import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import TimerSession from "@/models/TimerSession";
import Subject from "@/models/Subject";
import Task from "@/models/Task";
import { requireAuth } from "@/lib/session";

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    const activeTimers = await TimerSession.find({
      userId: user.id,
      isActive: true,
    }).sort({ startAt: -1 });

    // Auto-handle mode switches and pauses for running timers
    const now = new Date();
    for (const timer of activeTimers) {
      if (!timer.isPaused && timer.taskId) {
        // Calculate elapsed time in current mode
        const elapsed = Math.floor((now - timer.startAt) / 1000);

        // Get task details to check limits
        const task = await Task.findById(timer.taskId);
        if (!task) continue;

        const focusLimitSeconds = task.defaultFocusMinutes * 60;
        const breakLimitSeconds = task.defaultBreakMinutes * 60;

        if (timer.timerMode === "focus") {
          // Check if focus time goal is reached
          const currentFocusTime =
            (timer.accumulatedFocusSeconds || 0) + elapsed;

          if (currentFocusTime >= focusLimitSeconds) {
            // Auto-pause when focus goal is reached
            timer.accumulatedSeconds += elapsed;
            timer.accumulatedFocusSeconds =
              (timer.accumulatedFocusSeconds || 0) + elapsed;
            timer.focusSeconds = timer.accumulatedFocusSeconds;
            timer.isPaused = true;
            timer.startAt = now;
            timer.lastHeartbeatAt = now;
            await timer.save();

            // Check if task should be auto-completed
            const totalFocusSeconds =
              (task.totalFocusSeconds || 0) + timer.accumulatedFocusSeconds;
            if (
              totalFocusSeconds >= focusLimitSeconds &&
              task.status !== "completed" &&
              task.status !== "cancelled"
            ) {
              task.status = "completed";
              task.completedAt = new Date();
              await task.save();
            }
          }
        } else if (timer.timerMode === "break") {
          // Check if break time is completed
          const currentBreakTime =
            (timer.accumulatedBreakSeconds || 0) + elapsed;

          if (currentBreakTime >= breakLimitSeconds) {
            // Auto-switch to focus mode and pause
            timer.accumulatedSeconds += elapsed;
            timer.accumulatedBreakSeconds =
              (timer.accumulatedBreakSeconds || 0) + elapsed;
            timer.breakSeconds = timer.accumulatedBreakSeconds;
            timer.timerMode = "focus";
            timer.isPaused = true;
            timer.startAt = now;
            timer.lastHeartbeatAt = now;
            await timer.save();
          }
        }
      }
    }

    // Re-fetch timers after potential updates
    const updatedTimers = await TimerSession.find({
      userId: user.id,
      isActive: true,
    }).sort({ startAt: -1 });

    // Fetch subject details
    const subjectIds = updatedTimers.map((t) => t.subjectId);
    const subjects = await Subject.find({ _id: { $in: subjectIds } });

    const subjectMap = {};
    subjects.forEach((subject) => {
      subjectMap[subject._id.toString()] = subject;
    });

    // Fetch task details
    const taskIds = updatedTimers.map((t) => t.taskId).filter(Boolean);
    const tasks = await Task.find({ _id: { $in: taskIds } });

    const taskMap = {};
    tasks.forEach((task) => {
      taskMap[task._id.toString()] = task;
    });

    // Enrich timers with subject and task data
    const enrichedTimers = updatedTimers.map((timer) => {
      const subject = subjectMap[timer.subjectId.toString()];
      const task = timer.taskId ? taskMap[timer.taskId.toString()] : null;
      return {
        ...timer.toObject(),
        subject: subject
          ? {
              _id: subject._id,
              title: subject.title,
              color: subject.color,
              icon: subject.icon,
            }
          : null,
        task: task
          ? {
              _id: task._id,
              title: task.title,
              studyGoalMinutes: task.studyGoalMinutes,
            }
          : null,
      };
    });

    return NextResponse.json({ timers: enrichedTimers });
  } catch (error) {
    console.error("Get active timers error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch active timers" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
