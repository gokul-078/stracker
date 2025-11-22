'use client';

import { useSession } from 'next-auth/react';
import { Bell, Search, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function TopNav() {
  const { data: session } = useSession();
  const [todayStats, setTodayStats] = useState({ totalSeconds: 0, subjects: [] });

  useEffect(() => {
    // Fetch today's stats
    const fetchTodayStats = async () => {
      try {
        const response = await fetch('/api/stats/today');
        if (response.ok) {
          const data = await response.json();
          setTodayStats(data);
        }
      } catch (error) {
        console.error('Failed to fetch today stats:', error);
      }
    };

    if (session?.user) {
      fetchTodayStats();
      // Refresh every 30 seconds
      const interval = setInterval(fetchTodayStats, 30000);
      return () => clearInterval(interval);
    }
  }, [session]);

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  return (
    <header className="fixed top-0 left-56 right-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 z-10">
      <div className="h-full px-6 py-3 flex items-center justify-between">
        {/* Left: Today's Stats */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Today's Study Time:
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {formatTime(todayStats.totalSeconds)}
            </div>
          </div>

          {todayStats.subjects.length > 0 && (
            <div className="flex items-center gap-2">
              {todayStats.subjects.slice(0, 3).map((subject) => (
                <div
                  key={subject.subjectId}
                  className="flex items-center gap-1 px-2 py-1 rounded-full text-xs"
                  style={{ backgroundColor: `${subject.color}20`, color: subject.color }}
                >
                  <span className="font-medium">{subject.title}</span>
                  <span>·</span>
                  <span>{formatTime(subject.totalSeconds)}</span>
                </div>
              ))}
              {todayStats.subjects.length > 3 && (
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  +{todayStats.subjects.length - 3} more
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          {/* Search */}
          <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <Search className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>

          {/* Quick Add */}
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">Add Subject</span>
          </button>

          {/* Notifications */}
          <button className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* User Avatar */}
          <div className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-800">
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900 dark:text-white">
                {session?.user?.name || 'User'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {session?.user?.email}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

