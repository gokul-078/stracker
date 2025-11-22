"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import AuthenticatedLayout from "@/components/layout/AuthenticatedLayout";
import TaskCard from "@/components/tasks/TaskCard";
import AddTaskModal from "@/components/tasks/AddTaskModal";
import * as Icons from "lucide-react";
import { ArrowLeft, Plus, ListTodo } from "lucide-react";

export default function SubjectTasksPage() {
  const router = useRouter();
  const params = useParams();
  const { status } = useSession();
  const [subject, setSubject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activeTimers, setActiveTimers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  useEffect(() => {
    if (status === "authenticated") {
      fetchData();
    }
  }, [status, params.subjectId]);

  // Real-time updates - refresh task list every 2 seconds when there's an active timer
  useEffect(() => {
    if (status !== "authenticated") return;

    const interval = setInterval(() => {
      fetchData();
    }, 2000); // Update every 2 seconds

    return () => clearInterval(interval);
  }, [status, params.subjectId]);

  const fetchData = async () => {
    try {
      const [subjectRes, tasksRes, timersRes] = await Promise.all([
        fetch(`/api/subjects/${params.subjectId}`),
        fetch(`/api/subjects/${params.subjectId}/tasks`),
        fetch(`/api/timers/active`),
      ]);

      if (subjectRes.ok) {
        const data = await subjectRes.json();
        setSubject(data.subject);
      }

      if (tasksRes.ok) {
        const data = await tasksRes.json();
        setTasks(data.tasks || []);
      }

      if (timersRes.ok) {
        const data = await timersRes.json();
        setActiveTimers(data.timers || []);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (formData) => {
    try {
      const response = await fetch(`/api/subjects/${params.subjectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to create task");
      }
    } catch (error) {
      console.error("Create task error:", error);
      alert("Failed to create task");
    }
  };

  const handleEditTask = async (formData) => {
    try {
      const response = await fetch(`/api/tasks/${editingTask._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setEditingTask(null);
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to update task");
      }
    } catch (error) {
      console.error("Update task error:", error);
      alert("Failed to update task");
    }
  };

  const handleDeleteTask = async (task) => {
    if (!confirm(`Are you sure you want to delete "${task.title}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchData();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to delete task");
      }
    } catch (error) {
      console.error("Delete task error:", error);
      alert("Failed to delete task");
    }
  };

  if (status === "loading" || loading) {
    return null;
  }

  if (!subject) {
    return (
      <AuthenticatedLayout>
        <div className="max-w-7xl mx-auto text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">Subject not found</p>
        </div>
      </AuthenticatedLayout>
    );
  }

  const IconComponent = Icons[subject.icon] || Icons.BookOpen;

  return (
    <AuthenticatedLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Study Tracks</span>
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: `${subject.color}20` }}
              >
                <IconComponent
                  className="w-8 h-8"
                  style={{ color: subject.color }}
                />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {subject.title}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  {subject.description || "Manage your study tasks"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 rounded-xl text-white font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity"
              style={{ backgroundColor: subject.color }}
            >
              <Plus className="w-5 h-5" />
              Add Task
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
            <ListTodo className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No tasks yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Create your first study task to get started
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 rounded-xl text-white font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
              style={{ backgroundColor: subject.color }}
            >
              <Plus className="w-5 h-5" />
              Add Task
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.map((task) => {
              // Find active timer for this task
              const activeTimer = activeTimers.find(
                (timer) => timer.taskId === task._id
              );

              return (
                <TaskCard
                  key={task._id}
                  task={task}
                  activeTimer={activeTimer}
                  subjectColor={subject.color}
                  onEdit={(task) => setEditingTask(task)}
                  onDelete={handleDeleteTask}
                />
              );
            })}
          </div>
        )}

        <AddTaskModal
          isOpen={showAddModal || !!editingTask}
          onClose={() => {
            setShowAddModal(false);
            setEditingTask(null);
          }}
          onSubmit={editingTask ? handleEditTask : handleAddTask}
          task={editingTask}
          subjectColor={subject.color}
        />
      </div>
    </AuthenticatedLayout>
  );
}
