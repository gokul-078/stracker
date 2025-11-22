"use client";

import Link from "next/link";
import {
  Clock,
  Calendar,
  Target,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  CheckCircle,
  Timer,
} from "lucide-react";
import { useState, useEffect } from "react";
import { formatSeconds, formatSecondsLong } from "@/lib/timeUtils";
import { format } from "date-fns";

export default function TaskCard({
  task,
  activeTimer,
  subjectColor,
  onEdit,
  onDelete,
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Update current time every second when timer is active
  useEffect(() => {
    if (!activeTimer || activeTimer.isPaused) {
      setCurrentTime(0);
      return;
    }

    const updateTime = () => {
      const elapsed = Math.floor(
        (Date.now() - new Date(activeTimer.startAt).getTime()) / 1000
      );
      setCurrentTime(elapsed);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  // Calculate real-time totals and countdown display
  const calculateRealTimeTotals = () => {
    let focusSeconds = task.totalFocusSeconds || 0;
    let breakSeconds = task.totalBreakSeconds || 0;

    if (activeTimer) {
      // Add accumulated time from current session
      focusSeconds += activeTimer.accumulatedFocusSeconds || 0;
      breakSeconds += activeTimer.accumulatedBreakSeconds || 0;

      // If timer is running and not paused, add current elapsed time to appropriate mode
      if (!activeTimer.isPaused) {
        if (activeTimer.timerMode === "focus") {
          focusSeconds += currentTime;
        } else {
          breakSeconds += currentTime;
        }
      }
    }

    return { focusSeconds, breakSeconds };
  };

  // Calculate countdown timer display (same logic as main timer page)
  const calculateCountdownDisplay = () => {
    if (!activeTimer) {
      // Timer not started - show full focus time
      return {
        displayTime: task.defaultFocusMinutes * 60,
        mode: "focus",
        isRunning: false,
      };
    }

    const timerMode = activeTimer.timerMode || "focus";
    const limitSeconds =
      timerMode === "focus"
        ? task.defaultFocusMinutes * 60
        : task.defaultBreakMinutes * 60;

    if (activeTimer.isPaused) {
      // When paused, show remaining time from when it was paused
      const accumulatedInMode =
        timerMode === "focus"
          ? activeTimer.accumulatedFocusSeconds || 0
          : activeTimer.accumulatedBreakSeconds || 0;

      return {
        displayTime: Math.max(limitSeconds - accumulatedInMode, 0),
        mode: timerMode,
        isRunning: false,
      };
    } else {
      // Timer is running - calculate countdown
      const accumulatedInMode =
        timerMode === "focus"
          ? activeTimer.accumulatedFocusSeconds || 0
          : activeTimer.accumulatedBreakSeconds || 0;

      const elapsedInMode = accumulatedInMode + currentTime;
      const displayTime = Math.max(limitSeconds - elapsedInMode, 0);

      return {
        displayTime,
        mode: timerMode,
        isRunning: true,
      };
    }
  };

  const { focusSeconds, breakSeconds } = calculateRealTimeTotals();
  const countdown = calculateCountdownDisplay();
  const totalSeconds = focusSeconds + breakSeconds;
  const goalSeconds = task.studyGoalMinutes * 60;
  const progress =
    goalSeconds > 0 ? Math.min((totalSeconds / goalSeconds) * 100, 100) : 0;

  // Task is completed when focus time goal is reached (not total time)
  const focusGoalSeconds = task.defaultFocusMinutes * 60;
  const focusProgress =
    focusGoalSeconds > 0 ? (focusSeconds / focusGoalSeconds) * 100 : 0;
  const isCompleted = task.status === "completed" || focusProgress >= 100;

  const getStatusColor = () => {
    if (isCompleted) return "text-green-600 dark:text-green-400";
    if (task.status === "in-progress")
      return "text-blue-600 dark:text-blue-400";
    if (task.status === "cancelled") return "text-red-600 dark:text-red-400";
    return "text-gray-600 dark:text-gray-400";
  };

  const getStatusText = () => {
    if (isCompleted) return "Completed";
    if (task.status === "in-progress") return "In Progress";
    if (task.status === "cancelled") return "Cancelled";
    return "Pending";
  };

  return (
    <Link
      href={`/study/${task.subjectId}/tasks/${task._id}`}
      className="relative block bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-lg transition-all cursor-pointer"
      style={{
        borderLeftColor: subjectColor,
        borderLeftWidth: "4px",
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            {task.title}
          </h3>
          {task.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {task.description}
            </p>
          )}
        </div>

        {/* Menu */}
        <div className="relative ml-2" onClick={(e) => e.preventDefault()}>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-20">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowMenu(false);
                  onEdit(task);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Edit className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowMenu(false);
                  onDelete(task);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Meta Info */}
      <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4" />
          <span>{format(new Date(task.date), "MMM dd, yyyy")}</span>
        </div>
        {task.startTime && (
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{task.startTime}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Target className="w-4 h-4" />
          <span>Goal: {task.studyGoalMinutes} min</span>
        </div>
        <div
          className={`flex items-center gap-1.5 font-medium ${getStatusColor()}`}
        >
          {isCompleted && <CheckCircle className="w-4 h-4" />}
          <span>{getStatusText()}</span>
        </div>
      </div>

      {/* Timer Display - Show if timer is active OR Focused Time if completed OR Motivational message */}
      {isCompleted ? (
        <div className="mb-3 p-3 bg-linear-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Focused Time
              </span>
            </div>
            <div className="text-lg font-bold text-green-600 dark:text-green-400">
              {formatSeconds(focusSeconds)}
            </div>
          </div>
        </div>
      ) : activeTimer ? (
        <div className="mb-3 p-3 bg-linear-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Timer
                className={`w-4 h-4 ${
                  countdown.mode === "focus"
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-yellow-600 dark:text-yellow-400"
                }`}
              />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {countdown.mode === "focus" ? "Focus Time" : "Break Time"}
                {activeTimer.isPaused && " (Paused)"}
              </span>
            </div>
            <div
              className={`text-lg font-bold ${
                countdown.mode === "focus"
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-yellow-600 dark:text-yellow-400"
              }`}
            >
              {formatSecondsLong(countdown.displayTime)}
            </div>
          </div>
        </div>
      ) : focusSeconds === 0 ? (
        <div className="mb-3 p-3 bg-linear-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-center">
            <p className="text-sm font-medium text-purple-700 dark:text-purple-300 text-center italic">
              Start your focus and conquer your goals! 🚀
            </p>
          </div>
        </div>
      ) : null}

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1.5">
          <span>Progress</span>
          <span>
            {formatSeconds(totalSeconds)} / {formatSeconds(goalSeconds)}
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="h-2 rounded-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              backgroundColor: subjectColor,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500 mt-1">
          <span>{progress.toFixed(0)}% complete</span>
        </div>
      </div>

      {/* Time Breakdown */}
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-blue-500" />
          <span className="text-gray-600 dark:text-gray-400">
            Focus: {formatSeconds(focusSeconds)}/
            {formatSeconds(task.defaultFocusMinutes * 60)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-yellow-500" />
          <span className="text-gray-600 dark:text-gray-400">
            Break: {formatSeconds(breakSeconds)}/
            {formatSeconds(task.defaultBreakMinutes * 60)}
          </span>
        </div>
      </div>
    </Link>
  );
}
