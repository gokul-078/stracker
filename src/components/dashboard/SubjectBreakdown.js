'use client';

import * as Icons from 'lucide-react';
import { formatSeconds } from '@/lib/timeUtils';

export default function SubjectBreakdown({ subjectTotals, totalSeconds }) {
  if (!subjectTotals || subjectTotals.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        No study data yet. Start a timer to see your breakdown!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {subjectTotals.map((item) => {
        const subject = item.subject;
        if (!subject) return null;

        const IconComponent = Icons[subject.icon] || Icons.BookOpen;
        const percentage = totalSeconds > 0 ? (item.seconds / totalSeconds) * 100 : 0;

        return (
          <div key={item.subjectId} className="space-y-2">
            {/* Subject Info */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${subject.color}20` }}
                >
                  <IconComponent
                    className="w-5 h-5"
                    style={{ color: subject.color }}
                  />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">
                    {subject.title}
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {item.sessions} session{item.sessions !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900 dark:text-white">
                  {formatSeconds(item.seconds)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {percentage.toFixed(1)}%
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all duration-500"
                style={{
                  width: `${percentage}%`,
                  backgroundColor: subject.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

