"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { format } from "date-fns";

export default function AddTaskModal({
  isOpen,
  onClose,
  onSubmit,
  task,
  subjectColor,
}) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: format(new Date(), "yyyy-MM-dd"),
    startTime: "",
    studyGoalMinutes: 60,
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  });

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || "",
        description: task.description || "",
        date: task.date
          ? format(new Date(task.date), "yyyy-MM-dd")
          : format(new Date(), "yyyy-MM-dd"),
        startTime: task.startTime || "",
        studyGoalMinutes: task.studyGoalMinutes || 60,
        defaultFocusMinutes: task.defaultFocusMinutes || 25,
        defaultBreakMinutes: task.defaultBreakMinutes || 5,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        date: format(new Date(), "yyyy-MM-dd"),
        startTime: "",
        studyGoalMinutes: 60,
        defaultFocusMinutes: 25,
        defaultBreakMinutes: 5,
      });
    }
  }, [task, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {task ? "Edit Task" : "Add New Task"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Task Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
              placeholder="e.g., English Grammar"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0 resize-none"
              style={{ "--tw-ring-color": subjectColor }}
              placeholder="Add details about this task..."
              rows={3}
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date *
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
              required
            />
          </div>

          {/* Start Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Time (Optional)
            </label>
            <input
              type="time"
              value={formData.startTime}
              onChange={(e) =>
                setFormData({ ...formData, startTime: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Set a reminder time for this task
            </p>
          </div>

          {/* Study Goal */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Study Goal (minutes) *
            </label>
            <input
              type="number"
              value={formData.studyGoalMinutes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  studyGoalMinutes: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
              min="1"
              placeholder="e.g., 180 (3 hours)"
              required
            />
          </div>

          {/* Focus Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Focus Time (minutes) *
            </label>
            <input
              type="number"
              value={formData.defaultFocusMinutes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  defaultFocusMinutes: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
              min="1"
              placeholder="e.g., 25"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Timer will count down from this duration during focus mode
            </p>
          </div>

          {/* Break Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Break Time (minutes) *
            </label>
            <input
              type="number"
              value={formData.defaultBreakMinutes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  defaultBreakMinutes: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-0"
              style={{ "--tw-ring-color": subjectColor }}
              min="1"
              placeholder="e.g., 5"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Timer will count down from this duration during break mode and
              auto-switch to focus when time is up
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: subjectColor }}
            >
              {task ? "Update Task" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
