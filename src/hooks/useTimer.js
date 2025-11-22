'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export function useTimer(initialTimer = null) {
  const [timer, setTimer] = useState(initialTimer);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (initialTimer) {
      setTimer(initialTimer);
      setIsRunning(initialTimer.isActive && !initialTimer.isPaused);
      
      // Calculate initial elapsed time
      const now = new Date();
      const startTime = new Date(initialTimer.startAt);
      const elapsed = Math.floor((now - startTime) / 1000);
      setElapsedSeconds(initialTimer.accumulatedSeconds + (initialTimer.isPaused ? 0 : elapsed));
    }
  }, [initialTimer]);

  useEffect(() => {
    if (isRunning && timer && !timer.isPaused) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timer]);

  const startTimer = useCallback(async (subjectId) => {
    try {
      const response = await fetch('/api/timers/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjectId }),
      });

      if (response.ok) {
        const data = await response.json();
        setTimer(data.timer);
        setElapsedSeconds(0);
        setIsRunning(true);
        return data.timer;
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to start timer');
      }
    } catch (error) {
      console.error('Start timer error:', error);
      throw error;
    }
  }, []);

  const pauseTimer = useCallback(async () => {
    if (!timer) return;

    try {
      const response = await fetch('/api/timers/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timerId: timer._id }),
      });

      if (response.ok) {
        const data = await response.json();
        setTimer(data.timer);
        setIsRunning(false);
        return data.timer;
      }
    } catch (error) {
      console.error('Pause timer error:', error);
      throw error;
    }
  }, [timer]);

  const resumeTimer = useCallback(async () => {
    if (!timer) return;

    try {
      const response = await fetch('/api/timers/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timerId: timer._id }),
      });

      if (response.ok) {
        const data = await response.json();
        setTimer(data.timer);
        setIsRunning(true);
        return data.timer;
      }
    } catch (error) {
      console.error('Resume timer error:', error);
      throw error;
    }
  }, [timer]);

  const stopTimer = useCallback(async () => {
    if (!timer) return;

    try {
      const response = await fetch('/api/timers/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timerId: timer._id }),
      });

      if (response.ok) {
        const data = await response.json();
        setTimer(null);
        setElapsedSeconds(0);
        setIsRunning(false);
        return data;
      }
    } catch (error) {
      console.error('Stop timer error:', error);
      throw error;
    }
  }, [timer]);

  const formatTime = useCallback((seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  return {
    timer,
    elapsedSeconds,
    isRunning,
    isPaused: timer?.isPaused || false,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    formatTime,
  };
}

