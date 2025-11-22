"use client";

import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import AuthenticatedLayout from "@/components/layout/AuthenticatedLayout";
import SubjectCard from "@/components/subjects/SubjectCard";
import AddSubjectModal from "@/components/subjects/AddSubjectModal";

export default function StudyPage() {
  const [subjects, setSubjects] = useState([]);
  const [activeTimers, setActiveTimers] = useState([]);
  const [todayStats, setTodayStats] = useState(null);
  const [subjectTasks, setSubjectTasks] = useState({});
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Real-time updates - refresh every 2 seconds to update timer progress
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [subjectsRes, timersRes, statsRes] = await Promise.all([
        fetch("/api/subjects"),
        fetch("/api/timers/active"),
        fetch("/api/stats/today"),
      ]);

      if (subjectsRes.ok) {
        const data = await subjectsRes.json();
        setSubjects(data.subjects);

        // Fetch tasks for each subject
        const tasksData = {};
        const today = new Date().toISOString().split("T")[0];

        await Promise.all(
          data.subjects.map(async (subject) => {
            try {
              const tasksRes = await fetch(
                `/api/subjects/${subject._id}/tasks`
              );
              if (tasksRes.ok) {
                const tasksJson = await tasksRes.json();
                // Filter tasks for today
                const todayTasks = tasksJson.tasks.filter((task) => {
                  const taskDate = new Date(task.date)
                    .toISOString()
                    .split("T")[0];
                  return taskDate === today;
                });
                tasksData[subject._id] = todayTasks;
              }
            } catch (err) {
              console.error(
                `Failed to fetch tasks for subject ${subject._id}:`,
                err
              );
              tasksData[subject._id] = [];
            }
          })
        );

        setSubjectTasks(tasksData);
      }

      if (timersRes.ok) {
        const data = await timersRes.json();
        setActiveTimers(data.timers || []);
      }

      if (statsRes.ok) {
        const data = await statsRes.json();
        setTodayStats(data);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch("/api/subjects");
      if (response.ok) {
        const data = await response.json();
        setSubjects(data.subjects);
      }
    } catch (error) {
      console.error("Failed to fetch subjects:", error);
    }
  };

  const handleCreateSubject = async (formData) => {
    try {
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchSubjects();
        setIsModalOpen(false);
      }
    } catch (error) {
      console.error("Failed to create subject:", error);
    }
  };

  const handleUpdateSubject = async (formData) => {
    try {
      const response = await fetch(`/api/subjects/${editingSubject._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchSubjects();
        setIsModalOpen(false);
        setEditingSubject(null);
      }
    } catch (error) {
      console.error("Failed to update subject:", error);
    }
  };

  const handleDeleteSubject = async (subject) => {
    if (!confirm(`Are you sure you want to delete "${subject.title}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/subjects/${subject._id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        await fetchSubjects();
      }
    } catch (error) {
      console.error("Failed to delete subject:", error);
    }
  };

  const handleEdit = (subject) => {
    setEditingSubject(subject);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingSubject(null);
  };

  return (
    <AuthenticatedLayout>
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Study Tracks
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your subjects and track your study progress
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Subject
          </button>
        </div>

        {/* Subjects Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              Loading subjects...
            </p>
          </div>
        ) : subjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No subjects yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Create your first subject to start tracking your study time
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Your First Subject
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((subject) => {
              // Find active timer for this subject's tasks
              const todayTasks = subjectTasks[subject._id] || [];

              // Find all active timers for this subject's tasks
              const subjectActiveTimers = activeTimers.filter((timer) =>
                todayTasks.some((task) => task._id === timer.taskId)
              );

              return (
                <SubjectCard
                  key={subject._id}
                  subject={subject}
                  onEdit={handleEdit}
                  onDelete={handleDeleteSubject}
                  activeTimers={subjectActiveTimers}
                  todayTasks={todayTasks}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Subject Modal */}
      <AddSubjectModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={editingSubject ? handleUpdateSubject : handleCreateSubject}
        initialData={editingSubject}
      />
    </AuthenticatedLayout>
  );
}
