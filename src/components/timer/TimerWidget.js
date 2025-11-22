"use client";

import { useState, useEffect } from "react";
import { Play, Pause, Square } from "lucide-react";
import * as Icons from "lucide-react";
import { useRouter } from "next/navigation";

export default function TimerWidget({ initialTimer, onStop, onUpdate }) {
  const router = useRouter();
  const [timer, setTimer] = useState(initialTimer);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    setTimer(initialTimer);
  }, [initialTimer]);

  const isRunning = timer?.isActive && !timer?.isPaused;
  const isPaused = timer?.isPaused || false;

  // Calculate total task time (task accumulated + current session)
  useEffect(() => {
    if (!timer || !isRunning || isPaused) {
      setCurrentTime(0);
      return;
    }

    const calculateElapsed = () => {
      return Math.floor((Date.now() - new Date(timer.startAt)) / 1000);
    };

    setCurrentTime(calculateElapsed());

    const interval = setInterval(() => {
      setCurrentTime(calculateElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [timer, isRunning, isPaused]);

  // Calculate countdown timer display
  let displayTime = 0;
  const timerMode = timer?.timerMode || "focus";

  if (timer && isRunning && !isPaused) {
    // Get the limit for current mode
    const limitSeconds =
      timerMode === "focus"
        ? timer.task?.defaultFocusMinutes * 60 || 1500 // Default 25 min
        : timer.task?.defaultBreakMinutes * 60 || 300; // Default 5 min

    // Get accumulated time in current mode from this session
    const accumulatedInMode =
      timerMode === "focus"
        ? timer.accumulatedFocusSeconds || 0
        : timer.accumulatedBreakSeconds || 0;

    // Calculate elapsed in current mode
    const elapsedInMode = accumulatedInMode + currentTime;

    // Countdown: limit - elapsed
    displayTime = Math.max(limitSeconds - elapsedInMode, 0);
  } else if (timer && isPaused) {
    // When paused, show remaining time from when it was paused
    const limitSeconds =
      timerMode === "focus"
        ? timer.task?.defaultFocusMinutes * 60 || 1500
        : timer.task?.defaultBreakMinutes * 60 || 300;

    const accumulatedInMode =
      timerMode === "focus"
        ? timer.accumulatedFocusSeconds || 0
        : timer.accumulatedBreakSeconds || 0;

    displayTime = Math.max(limitSeconds - accumulatedInMode, 0);
  } else if (timer) {
    // Timer exists but not running - show full focus time
    displayTime = timer.task?.defaultFocusMinutes * 60 || 1500;
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handlePause = async (e) => {
    e.stopPropagation();
    try {
      const response = await fetch("/api/timers/pause", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timerId: timer._id }),
      });
      if (response.ok) {
        if (onUpdate) onUpdate();
      }
    } catch (error) {
      console.error("Pause timer error:", error);
    }
  };

  const handleResume = async (e) => {
    e.stopPropagation();
    try {
      const response = await fetch("/api/timers/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timerId: timer._id }),
      });
      if (response.ok) {
        if (onUpdate) onUpdate();
      }
    } catch (error) {
      console.error("Resume timer error:", error);
    }
  };

  const handleStop = async (e) => {
    e.stopPropagation();
    try {
      const response = await fetch("/api/timers/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timerId: timer._id }),
      });
      if (response.ok) {
        if (onStop) onStop();
      }
    } catch (error) {
      console.error("Stop timer error:", error);
    }
  };

  const handleCardClick = () => {
    if (timer.taskId) {
      router.push(`/study/${timer.subjectId}/tasks/${timer.taskId}`);
    }
  };

  if (!timer || !timer.subject) return null;

  const IconComponent = Icons[timer.subject.icon] || Icons.BookOpen;

  return (
    <div
      onClick={handleCardClick}
      className="bg-white dark:bg-gray-900 rounded-lg border-2 p-4 cursor-pointer hover:shadow-lg transition-all"
      style={{ borderColor: timer.subject.color }}
    >
      <div className="flex items-center justify-between">
        {/* Subject Info */}
        <div className="flex items-center gap-3 flex-1">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${timer.subject.color}20` }}
          >
            <IconComponent
              className="w-5 h-5"
              style={{ color: timer.subject.color }}
            />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 dark:text-white">
              {timer.subject.title}
            </h4>
            {timer.task && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {timer.task.title}
              </p>
            )}
            <p
              className="text-2xl font-mono font-bold"
              style={{ color: timer.subject.color }}
            >
              {formatTime(displayTime)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {timerMode === "focus" ? "Focus" : "Break"}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {isPaused ? (
            <button
              onClick={handleResume}
              className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/30 transition-colors"
              title="Resume"
            >
              <Play className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="p-2 rounded-lg bg-yellow-100 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/30 transition-colors"
              title="Pause"
            >
              <Pause className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={handleStop}
            className="p-2 rounded-lg bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
            title="Stop"
          >
            <Square className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-3 flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${
            isPaused ? "bg-yellow-500" : "bg-green-500 animate-pulse"
          }`}
        />
        <span className="text-xs text-gray-600 dark:text-gray-400">
          {isPaused ? "Paused" : "Running"}
        </span>
      </div>
    </div>
  );
}
