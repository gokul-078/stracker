"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import AuthenticatedLayout from "@/components/layout/AuthenticatedLayout";
import {
  ArrowLeft,
  Play,
  Pause,
  Coffee,
  Zap,
  Target,
  CheckCircle,
} from "lucide-react";
import { formatSeconds, formatSecondsLong } from "@/lib/timeUtils";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function TaskTimerPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { status } = useSession();

  const [task, setTask] = useState(null);
  const [subject, setSubject] = useState(null);
  const [timer, setTimer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timerMode, setTimerMode] = useState("focus"); // "focus" or "break"
  const [autoStarted, setAutoStarted] = useState(false);

  // Fetch task and subject data
  const fetchData = useCallback(async () => {
    try {
      const [taskRes, timerRes] = await Promise.all([
        fetch(`/api/tasks/${params.taskId}`),
        fetch(`/api/timers/active`),
      ]);

      if (taskRes.ok) {
        const data = await taskRes.json();
        setTask(data.task);
        setSubject(data.task.subject);
      }

      if (timerRes.ok) {
        const data = await timerRes.json();
        const activeTimer = data.timers?.find(
          (t) => t.taskId === params.taskId
        );
        if (activeTimer) {
          setTimer(activeTimer);
          setIsRunning(!activeTimer.isPaused);
          setIsPaused(activeTimer.isPaused);
          setTimerMode(activeTimer.timerMode || "focus");
        }
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, [params.taskId]);

  useEffect(() => {
    if (status === "authenticated") {
      fetchData();
    }
  }, [status, fetchData]);

  const handleStart = async () => {
    try {
      const response = await fetch("/api/timers/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: subject._id,
          taskId: task._id,
        }),
      });

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error("Start timer error:", error);
    }
  };

  const handlePause = async () => {
    if (!timer) return;

    try {
      const response = await fetch("/api/timers/pause", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timerId: timer._id,
        }),
      });

      if (response.ok) {
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to pause timer");
      }
    } catch (error) {
      console.error("Pause timer error:", error);
      alert("Failed to pause timer");
    }
  };

  const handleResume = async () => {
    if (!timer) return;

    try {
      const response = await fetch("/api/timers/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timerId: timer._id,
        }),
      });

      if (response.ok) {
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to resume timer");
      }
    } catch (error) {
      console.error("Resume timer error:", error);
      alert("Failed to resume timer");
    }
  };

  const handleStop = async () => {
    if (!timer) return;

    if (
      !confirm(
        "Are you sure you want to stop this timer? Your progress will be saved."
      )
    ) {
      return;
    }

    try {
      const response = await fetch("/api/timers/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timerId: timer._id,
        }),
      });

      if (response.ok) {
        // Clear timer state immediately
        setTimer(null);
        setIsRunning(false);
        setIsPaused(false);
        setCurrentTime(0);
        setTimerMode("focus");
        // Fetch updated data
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to stop timer");
      }
    } catch (error) {
      console.error("Stop timer error:", error);
      alert("Failed to stop timer");
    }
  };

  const handleToggleMode = useCallback(
    async (pauseAfterSwitch = false) => {
      if (!timer) return;

      try {
        const response = await fetch("/api/timers/toggle-mode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            timerId: timer._id,
            pauseAfterSwitch,
          }),
        });

        if (response.ok) {
          fetchData();
        } else {
          const error = await response.json();
          alert(error.error || "Failed to toggle mode");
        }
      } catch (error) {
        console.error("Toggle mode error:", error);
        alert("Failed to toggle mode");
      }
    },
    [timer, fetchData]
  );

  // Auto-start timer if autostart parameter is present
  useEffect(() => {
    const shouldAutoStart = searchParams.get("autostart") === "true";
    if (
      shouldAutoStart &&
      !autoStarted &&
      task &&
      subject &&
      !timer &&
      !loading
    ) {
      setAutoStarted(true);
      handleStart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, task, subject, timer, loading, autoStarted]);

  // Update current time every 1000ms (1 second) for stable display
  useEffect(() => {
    if (!timer || !isRunning || isPaused) {
      setCurrentTime(0);
      return;
    }

    // Calculate initial elapsed time
    const calculateElapsed = () => {
      return Math.floor((Date.now() - new Date(timer.startAt)) / 1000);
    };

    // Set initial time
    setCurrentTime(calculateElapsed());

    // Update every second
    const interval = setInterval(() => {
      const elapsed = calculateElapsed();
      setCurrentTime(elapsed);

      // Auto-switch from break to focus if break time limit reached
      if (
        timerMode === "break" &&
        task &&
        task.defaultBreakMinutes &&
        !isPaused &&
        isRunning
      ) {
        const currentBreakTime = (timer.accumulatedBreakSeconds || 0) + elapsed;
        const breakLimitSeconds = task.defaultBreakMinutes * 60;

        if (currentBreakTime >= breakLimitSeconds) {
          // Auto-switch to focus mode and pause
          handleToggleMode(true);
        }
      }

      // Auto-pause when focus time goal is reached
      if (
        timerMode === "focus" &&
        task &&
        task.defaultFocusMinutes &&
        !isPaused &&
        isRunning
      ) {
        const currentFocusTime = (timer.accumulatedFocusSeconds || 0) + elapsed;
        const focusGoalSeconds = task.defaultFocusMinutes * 60;

        if (currentFocusTime >= focusGoalSeconds) {
          // Auto-pause when focus goal is reached
          handlePause();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    timer,
    isRunning,
    isPaused,
    timerMode,
    task,
    handleToggleMode,
    handlePause,
  ]);

  if (status === "loading" || loading) {
    return null;
  }

  if (!task || !subject) {
    return (
      <AuthenticatedLayout>
        <div className="max-w-7xl mx-auto text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">Task not found</p>
        </div>
      </AuthenticatedLayout>
    );
  }

  // Calculate current focus and break time (for stats)
  let focusTime = task.totalFocusSeconds || 0;
  let breakTime = task.totalBreakSeconds || 0;

  if (timer) {
    // Add accumulated time from current session
    focusTime += timer.accumulatedFocusSeconds || 0;
    breakTime += timer.accumulatedBreakSeconds || 0;

    // If timer is running and not paused, add current elapsed time to appropriate mode
    if (isRunning && !isPaused) {
      const elapsed = currentTime;

      if (timerMode === "focus") {
        focusTime += elapsed;
      } else {
        breakTime += elapsed;
      }
    }
  }

  const totalSeconds = focusTime + breakTime;
  const goalSeconds = task.studyGoalMinutes * 60;
  const progress =
    goalSeconds > 0 ? Math.min((totalSeconds / goalSeconds) * 100, 100) : 0;
  const remainingSeconds = Math.max(goalSeconds - totalSeconds, 0);

  // Task is completed when focus time goal is reached (not total time)
  const focusGoalSeconds = task.defaultFocusMinutes * 60;
  const focusProgress =
    focusGoalSeconds > 0 ? (focusTime / focusGoalSeconds) * 100 : 0;
  const isTaskCompleted = task.status === "completed" || focusProgress >= 100;

  // Check if break time is fully used
  const breakGoalSeconds = task.defaultBreakMinutes * 60;
  const hasBreakTimeLeft = breakTime < breakGoalSeconds;
  const canTakeBreak =
    task.defaultBreakMinutes > 0 && hasBreakTimeLeft && timerMode === "focus";

  // Calculate countdown timer display
  let displayTime = 0;
  if (timer && isRunning && !isPaused) {
    // Get the limit for current mode
    const limitSeconds =
      timerMode === "focus"
        ? task.defaultFocusMinutes * 60
        : task.defaultBreakMinutes * 60;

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
        ? task.defaultFocusMinutes * 60
        : task.defaultBreakMinutes * 60;

    const accumulatedInMode =
      timerMode === "focus"
        ? timer.accumulatedFocusSeconds || 0
        : timer.accumulatedBreakSeconds || 0;

    displayTime = Math.max(limitSeconds - accumulatedInMode, 0);
  } else {
    // Timer not started - show full focus time
    displayTime = task.defaultFocusMinutes * 60;
  }

  return (
    <AuthenticatedLayout>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="max-w-5xl mx-auto p-4">
          {/* Header */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Tasks</span>
          </button>

          {/* Main Timer Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-3xl shadow-2xl p-4 md:p-8 mb-4"
          >
            {/* Task Info */}
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-linear-to-r from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: subject.color }}
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {subject.title}
                  </span>
                </div>
                {isTaskCompleted && (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-linear-to-r from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">
                      Completed
                    </span>
                  </div>
                )}
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-2">
                {task.title}
              </h1>
              {task.description && (
                <p className="text-lg text-gray-600 dark:text-gray-400">
                  {task.description}
                </p>
              )}
              <div className="flex items-center justify-center gap-4 mt-4 text-sm text-gray-600 dark:text-gray-400">
                <span>{format(new Date(task.date), "MMM dd, yyyy")}</span>
                {task.startTime && (
                  <>
                    <span>•</span>
                    <span>{task.startTime}</span>
                  </>
                )}
              </div>
            </div>

            {/* Mode Indicator */}
            <AnimatePresence mode="wait">
              <motion.div
                key={timerMode}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="text-center mb-6"
              >
                <div
                  className={`inline-flex items-center gap-3 px-6 py-3 rounded-2xl ${
                    timerMode === "focus"
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "bg-gradient-to-r from-green-500 to-teal-500"
                  } text-white shadow-lg`}
                >
                  {timerMode === "focus" ? (
                    <Zap className="w-6 h-6" />
                  ) : (
                    <Coffee className="w-6 h-6" />
                  )}
                  <span className="text-xl font-bold">
                    {timerMode === "focus" ? "Focus Mode" : "Break Time"}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Timer Display or Completion Display */}
            <div className="text-center mb-8">
              {isTaskCompleted ? (
                <>
                  <p className="text-2xl text-gray-600 dark:text-gray-400 mb-4">
                    Your Focused Time
                  </p>
                  <div
                    className="text-7xl md:text-8xl font-bold bg-linear-to-r from-green-600 via-emerald-600 to-teal-600 bg-clip-text text-transparent mb-4 font-mono"
                    style={{
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatSecondsLong(focusTime)}
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="text-7xl md:text-8xl font-bold bg-linear-to-r from-purple-600 via-blue-600 to-pink-600 bg-clip-text text-transparent mb-4 font-mono"
                    style={{
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatSecondsLong(displayTime)}
                  </div>
                  <p className="text-lg text-gray-600 dark:text-gray-400">
                    {timer && isRunning && !isPaused
                      ? timerMode === "focus"
                        ? "Focus Time Remaining"
                        : "Break Time Remaining"
                      : timer && isPaused
                      ? "Paused"
                      : "Ready to Start"}
                  </p>
                </>
              )}
            </div>

            {/* Control Buttons - Hide when task is completed */}
            {!isTaskCompleted && (
              <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
                {!timer ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleStart}
                    className="px-8 py-4 rounded-2xl bg-linear-to-r from-blue-500 to-purple-500 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3"
                  >
                    <Play className="w-6 h-6" />
                    Start Timer
                  </motion.button>
                ) : (
                  <>
                    {isPaused ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleResume}
                        className="px-8 py-4 rounded-2xl bg-linear-to-r from-green-500 to-teal-500 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3"
                      >
                        <Play className="w-6 h-6" />
                        Resume
                      </motion.button>
                    ) : (
                      <>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={handlePause}
                          className="px-8 py-4 rounded-2xl bg-linear-to-r from-yellow-500 to-orange-500 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3"
                        >
                          <Pause className="w-6 h-6" />
                          Pause
                        </motion.button>
                        {/* Only show toggle mode button if break time is configured and available */}
                        {task && task.defaultBreakMinutes > 0 && (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleToggleMode(false)}
                            className={`px-8 py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3 ${
                              timerMode === "focus"
                                ? "bg-linear-to-r from-green-500 to-teal-500"
                                : "bg-linear-to-r from-blue-500 to-purple-500"
                            }`}
                            disabled={!canTakeBreak && timerMode === "focus"}
                            style={{
                              opacity:
                                !canTakeBreak && timerMode === "focus"
                                  ? 0.5
                                  : 1,
                              cursor:
                                !canTakeBreak && timerMode === "focus"
                                  ? "not-allowed"
                                  : "pointer",
                            }}
                          >
                            {timerMode === "focus" ? (
                              <>
                                <Coffee className="w-6 h-6" />
                                {canTakeBreak
                                  ? "Take a Break"
                                  : "Break Time Used"}
                              </>
                            ) : (
                              <>
                                <Zap className="w-6 h-6" />
                                End Break
                              </>
                            )}
                          </motion.button>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </motion.div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Focus Time */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-2xl shadow-lg p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Focus Time
                </h3>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {formatSeconds(focusTime)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Deep work sessions
              </p>
            </motion.div>

            {/* Break Time */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-2xl shadow-lg p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-3 rounded-xl bg-gradient-to-r from-green-500 to-teal-500">
                  <Coffee className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Break Time
                </h3>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {formatSeconds(breakTime)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {task.defaultBreakMinutes
                  ? `Limit: ${task.defaultBreakMinutes} min`
                  : "Rest & recharge"}
              </p>
              {task.defaultBreakMinutes &&
                timerMode === "break" &&
                isRunning && (
                  <div className="mt-2">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-green-500 to-teal-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            (breakTime / (task.defaultBreakMinutes * 60)) * 100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
            </motion.div>

            {/* Goal Progress */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-2xl shadow-lg p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Goal Progress
                </h3>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {progress.toFixed(0)}%
              </p>
              <div className="mt-3">
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-2 rounded-full bg-gradient-to-r from-orange-500 to-pink-500"
                  />
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {formatSeconds(remainingSeconds)} remaining
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
