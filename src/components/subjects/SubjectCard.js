"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Edit,
  Trash2,
  MoreVertical,
  Clock,
  PlayCircle,
  CheckCircle2,
} from "lucide-react";
import * as Icons from "lucide-react";

export default function SubjectCard({
  subject,
  onEdit,
  onDelete,
  activeTimers = [],
  todayTasks = [],
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const router = useRouter();

  // Get the icon component dynamically
  const IconComponent = Icons[subject.icon] || Icons.BookOpen;

  // Find the currently running timer (not paused)
  const runningTimer = activeTimers.find((timer) => !timer.isPaused);

  // Update current time every second when there's a running timer
  useEffect(() => {
    if (!runningTimer) {
      setCurrentTime(0);
      return;
    }

    const updateTime = () => {
      const elapsed = Math.floor(
        (Date.now() - new Date(runningTimer.startAt).getTime()) / 1000
      );
      setCurrentTime(elapsed);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [runningTimer]);

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) {
      return "0h 0m";
    }
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  // Calculate today's cumulative task time with real-time timer progress
  const calculateTodayProgress = () => {
    // Start with the total time from all today's tasks (stored in database)
    let progress = todayTasks.reduce((total, task) => {
      return (
        total + (task.totalFocusSeconds || 0) + (task.totalBreakSeconds || 0)
      );
    }, 0);

    // Add accumulated time from ALL active timers for this subject's tasks
    activeTimers.forEach((timer) => {
      const accumulatedInCurrentSession =
        (timer.accumulatedFocusSeconds || 0) +
        (timer.accumulatedBreakSeconds || 0);

      progress += accumulatedInCurrentSession;

      // If this timer is running (not paused), add current elapsed time
      if (!timer.isPaused && timer._id === runningTimer?._id) {
        progress += currentTime;
      }
    });

    return progress;
  };

  const todayProgress = calculateTodayProgress();

  // Calculate total task time goal for today (sum of all task goals)
  const totalTaskGoalSeconds = todayTasks.reduce((total, task) => {
    return total + (task.defaultFocusMinutes || 0) * 60;
  }, 0);

  const progressPercentage =
    totalTaskGoalSeconds > 0 ? (todayProgress / totalTaskGoalSeconds) * 100 : 0;

  // Find running task or upcoming task with priority order
  // Priority: 1. Task with RUNNING timer (not paused), 2. Task with paused timer, 3. In-progress task, 4. Pending task

  // Filter out completed and cancelled tasks first
  const activeTasks = todayTasks.filter(
    (task) => task.status !== "completed" && task.status !== "cancelled"
  );

  // Find task with RUNNING timer (not paused) - highest priority
  const taskWithRunningTimer = activeTasks.find((task) =>
    activeTimers.some((timer) => timer.taskId === task._id && !timer.isPaused)
  );

  // Find task with paused timer - second priority
  const taskWithPausedTimer = activeTasks.find((task) =>
    activeTimers.some((timer) => timer.taskId === task._id && timer.isPaused)
  );

  // Running task is the one with running timer, or paused timer if no running timer
  const runningTask = taskWithRunningTimer || taskWithPausedTimer;

  // For upcoming task, find the next task to work on
  // Priority: 1. In-progress tasks (without active timer), 2. Pending tasks
  const upcomingTask = runningTask
    ? null // If there's already a running task, don't show upcoming
    : activeTasks.find((task) => task.status === "in-progress") ||
      activeTasks.find((task) => task.status === "pending");

  // Task counts
  const totalTasksCount = todayTasks.length;
  const completedTasksCount =
    todayTasks.filter((task) => task.status === "completed").length || 0;
  const pendingTasksCount =
    todayTasks.filter(
      (task) => task.status === "pending" || task.status === "in-progress"
    ).length || 0;

  return (
    <div
      className="relative block bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 hover:shadow-lg transition-all cursor-pointer"
      style={{
        borderTopColor: subject.color,
        borderTopWidth: "3px",
      }}
      onClick={() => router.push(`/study/${subject._id}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${subject.color}20` }}
          >
            <IconComponent
              className="w-6 h-6"
              style={{ color: subject.color }}
            />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {subject.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Min Goal: {subject.minimumGoalPerDay} min/day
            </p>
          </div>
        </div>

        {/* Menu */}
        <div className="relative" onClick={(e) => e.preventDefault()}>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors z-10"
          >
            <MoreVertical className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-20">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowMenu(false);
                  onEdit(subject);
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowMenu(false);
                  onDelete(subject);
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      {subject.description && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
          {subject.description}
        </p>
      )}

      {/* Task Stats */}
      <div className="mb-4">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
          Today's Tasks
        </h4>
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {totalTasksCount}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              Total
            </div>
          </div>
          <div className="text-center p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="text-lg font-bold text-yellow-600 dark:text-yellow-400">
              {pendingTasksCount}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              Pending
            </div>
          </div>
          <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="text-lg font-bold text-green-600 dark:text-green-400">
              {completedTasksCount}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              Completed
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-600 dark:text-gray-400">
            Today's Focus Time
          </span>
          <span className="font-medium" style={{ color: subject.color }}>
            {formatTime(todayProgress)}
            {totalTaskGoalSeconds > 0 && (
              <> / {formatTime(totalTaskGoalSeconds)}</>
            )}
          </span>
        </div>
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(progressPercentage, 100)}%`,
              backgroundColor: subject.color,
            }}
          />
        </div>
      </div>

      {/* Task Status */}
      <div className="w-full">
        {runningTask ? (
          <div
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/study/${subject._id}/tasks/${runningTask._id}`);
            }}
            className="flex flex-col items-start gap-1 px-4 py-3 rounded-lg border-2 font-medium transition-all hover:shadow-md"
            style={{
              borderColor: subject.color,
              backgroundColor: `${subject.color}15`,
              color: subject.color,
            }}
          >
            <div className="flex items-center gap-2 w-full">
              <Clock className="w-4 h-4 animate-pulse" />
              <span className="text-sm font-semibold">Currently Studying:</span>
            </div>
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-medium truncate flex-1">
                {runningTask.title}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-white/50 dark:bg-black/20">
                View →
              </span>
            </div>
          </div>
        ) : upcomingTask ? (
          <div
            onClick={(e) => {
              e.stopPropagation();
              router.push(
                `/study/${subject._id}/tasks/${upcomingTask._id}?autostart=true`
              );
            }}
            className="flex flex-col items-start gap-1 px-4 py-3 rounded-lg border-2 border-dashed font-medium transition-all hover:shadow-md hover:border-solid"
            style={{
              borderColor: subject.color,
              color: subject.color,
            }}
          >
            <div className="flex items-center gap-2 w-full">
              <PlayCircle className="w-4 h-4" />
              <span className="text-sm font-semibold">Next Up:</span>
            </div>
            <div className="flex items-center justify-between w-full">
              <div className="flex-1">
                <span className="text-sm font-medium truncate block">
                  {upcomingTask.title}
                </span>
                {upcomingTask.startTime && (
                  <span className="text-xs opacity-75">
                    Scheduled: {upcomingTask.startTime}
                  </span>
                )}
              </div>
              <span
                className="text-xs px-2 py-1 rounded-full border ml-2"
                style={{ borderColor: subject.color }}
              >
                Start →
              </span>
            </div>
          </div>
        ) : (
          <div
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed font-medium transition-all"
            style={{
              borderColor: subject.color,
              color: subject.color,
              opacity: 0.6,
            }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-sm">
              {todayTasks && todayTasks.length > 0
                ? "All tasks completed!"
                : "No tasks scheduled"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
