'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import { formatSeconds } from '@/lib/timeUtils';

export default function StudyTimeChart({ data, subjects }) {
  // Transform data for chart
  const chartData = data.map(day => {
    const item = {
      date: format(parseISO(day.date), 'MMM dd'),
      fullDate: day.date,
      total: day.totalSeconds / 60, // Convert to minutes for better readability
    };

    // Add each subject's time
    day.subjects.forEach(subj => {
      if (subj.subject) {
        item[subj.subject.title] = subj.seconds / 60;
      }
    });

    return item;
  });

  // Get unique subjects for bars
  const subjectKeys = subjects.map(s => s.title);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-gray-900 dark:text-white mb-2">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-600 dark:text-gray-400">{entry.name}:</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {formatSeconds(Math.round(entry.value * 60))}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
          <XAxis
            dataKey="date"
            className="text-xs text-gray-600 dark:text-gray-400"
          />
          <YAxis
            className="text-xs text-gray-600 dark:text-gray-400"
            tickFormatter={(value) => `${Math.round(value)}m`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          {subjects.map((subject, index) => (
            <Bar
              key={subject._id}
              dataKey={subject.title}
              stackId="a"
              fill={subject.color}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

