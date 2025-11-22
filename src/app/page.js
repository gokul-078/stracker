"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import AuthenticatedLayout from "@/components/layout/AuthenticatedLayout";
import TimerWidget from "@/components/timer/TimerWidget";
import StatsCard from "@/components/dashboard/StatsCard";
import StudyTimeChart from "@/components/dashboard/StudyTimeChart";
import SubjectBreakdown from "@/components/dashboard/SubjectBreakdown";
import { Clock, Target, TrendingUp, BookOpen } from "lucide-react";
import { formatSeconds } from "@/lib/timeUtils";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTimers, setActiveTimers] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [timeRange, setTimeRange] = useState(7); // 7 or 30 days
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    } else if (status === "authenticated") {
      fetchData();
    }
  }, [status, router, timeRange]);

  const fetchData = async () => {
    try {
      const [timersRes, statsRes, subjectsRes] = await Promise.all([
        fetch("/api/timers/active"),
        fetch(`/api/stats/range?days=${timeRange}`),
        fetch("/api/subjects"),
      ]);

      if (timersRes.ok) {
        const data = await timersRes.json();
        setActiveTimers(data.timers);
      }

      if (statsRes.ok) { 
        const data = await statsRes.json();
        setStatsData(data);
      }

      if (subjectsRes.ok) {
        const data = await subjectsRes.json();
        setSubjects(data.subjects);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading" || status === "unauthenticated") {
    return null;
  }

  const summary = statsData?.summary || {
    totalSeconds: 0,
    totalSessions: 0,
    subjectTotals: [],
  };

  const avgSecondsPerDay = timeRange > 0 ? summary.totalSeconds / timeRange : 0;

  return (
    <AuthenticatedLayout>
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Welcome back, {session?.user?.name}! Track your study progress and
              stay motivated.
            </p>
          </div>

          {/* Time Range Toggle */}
          <div className="flex gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setTimeRange(7)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                timeRange === 7
                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setTimeRange(30)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                timeRange === 30
                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              30 Days
            </button>
          </div>
        </div>

        {/* Active Timers */}
        {activeTimers.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Active Timers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeTimers.map((timer) => (
                <TimerWidget
                  key={timer._id}
                  initialTimer={timer}
                  onStop={fetchData}
                  onUpdate={fetchData}
                />
              ))}
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Study Time"
            value={formatSeconds(summary.totalSeconds)}
            subtitle={`Last ${timeRange} days`}
            icon={Clock}
            color="blue"
          />
          <StatsCard
            title="Study Sessions"
            value={summary.totalSessions}
            subtitle={`${summary.totalSessions} session${
              summary.totalSessions !== 1 ? "s" : ""
            }`}
            icon={Target}
            color="green"
          />
          <StatsCard
            title="Daily Average"
            value={formatSeconds(Math.round(avgSecondsPerDay))}
            subtitle="Per day average"
            icon={TrendingUp}
            color="purple"
          />
          <StatsCard
            title="Active Subjects"
            value={subjects.length}
            subtitle={`${subjects.length} subject${
              subjects.length !== 1 ? "s" : ""
            }`}
            icon={BookOpen}
            color="orange"
          />
        </div>

        {/* Charts and Breakdown */}
        {statsData && statsData.dailyData && statsData.dailyData.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Study Time Chart */}
            <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                Study Time Trend
              </h2>
              <StudyTimeChart data={statsData.dailyData} subjects={subjects} />
            </div>

            {/* Subject Breakdown */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                Subject Breakdown
              </h2>
              <SubjectBreakdown
                subjectTotals={summary.subjectTotals}
                totalSeconds={summary.totalSeconds}
              />
            </div>
          </div>
        ) : (
          /* Getting Started */
          <div className="bg-linear-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-8 text-center">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Ready to start studying?
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Create your first subject and start tracking your study time!
            </p>
            <button
              onClick={() => router.push("/study")}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Go to Study Tracks
            </button>
          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
}
