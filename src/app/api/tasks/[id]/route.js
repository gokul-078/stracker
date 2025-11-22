import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Task from "@/models/Task";
import TimerSession from "@/models/TimerSession";
import { requireAuth } from "@/lib/session";

// GET /api/tasks/[id] - Get a single task
export async function GET(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;

    const task = await Task.findOne({
      _id: id,
      userId: user.id,
    }).populate("subjectId");

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Format the response to match what the frontend expects
    const formattedTask = {
      ...task.toObject(),
      subject: task.subjectId, // Rename subjectId to subject for consistency
    };

    return NextResponse.json({ task: formattedTask });
  } catch (error) {
    console.error("Get task error:", error);
    return NextResponse.json(
      { error: "Failed to fetch task" },
      { status: 500 }
    );
  }
}

// PUT /api/tasks/[id] - Update a task
export async function PUT(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;
    const body = await request.json();

    const task = await Task.findOne({
      _id: id,
      userId: user.id,
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Update allowed fields
    const allowedFields = [
      "title",
      "description",
      "date",
      "studyGoalMinutes",
      "defaultFocusMinutes",
      "defaultBreakMinutes",
      "status",
    ];

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        if (field === "date") {
          task[field] = new Date(body[field]);
        } else {
          task[field] = body[field];
        }
      }
    });

    await task.save();

    return NextResponse.json({ task });
  } catch (error) {
    console.error("Update task error:", error);
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/[id] - Delete a task
export async function DELETE(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;

    const task = await Task.findOne({
      _id: id,
      userId: user.id,
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Stop any active timer for this task
    const activeTimer = await TimerSession.findOne({
      userId: user.id,
      taskId: id,
      isActive: true,
    });

    if (activeTimer) {
      const now = new Date();

      // Calculate final duration
      let finalDuration = activeTimer.accumulatedSeconds;
      let finalFocusSeconds = activeTimer.accumulatedFocusSeconds || 0;
      let finalBreakSeconds = activeTimer.accumulatedBreakSeconds || 0;

      if (!activeTimer.isPaused) {
        const elapsed = Math.floor(
          (now - new Date(activeTimer.startAt)) / 1000
        );
        finalDuration += elapsed;

        if (activeTimer.timerMode === "focus") {
          finalFocusSeconds += elapsed;
        } else {
          finalBreakSeconds += elapsed;
        }
      }

      // Stop the timer
      activeTimer.endAt = now;
      activeTimer.durationSeconds = finalDuration;
      activeTimer.focusSeconds = finalFocusSeconds;
      activeTimer.breakSeconds = finalBreakSeconds;
      activeTimer.isActive = false;
      activeTimer.isPaused = false;
      await activeTimer.save();
    }

    // Delete the task
    await Task.findByIdAndDelete(id);

    return NextResponse.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Delete task error:", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 }
    );
  }
}
