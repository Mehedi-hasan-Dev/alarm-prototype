"use client";

import React, { useState, useEffect, useMemo } from "react";

interface Todo {
  id: number;
  task: string;
  created: string;
  expiry: string;
  completed: boolean;
  notified: boolean;
}

export default function TodoAlarmApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [task, setTask] = useState("");
  const [expiry, setExpiry] = useState("");
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission>("default");

  // Load from localStorage
  useEffect(() => {
    const savedTodos = localStorage.getItem("todos");
    if (savedTodos) {
      setTodos(JSON.parse(savedTodos));
    }

    // Request notification permission on first load
    if ("Notification" in window) {
      const currentPermission = Notification.permission;
      setNotificationPermission(currentPermission);

      if (currentPermission === "default") {
        Notification.requestPermission().then((permission) => {
          setNotificationPermission(permission);
        });
      }
    }
  }, []);

  // Save to localStorage whenever todos change
  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);

  // Auto-check for alarms every 30 seconds + immediate check when todos change
  useEffect(() => {
    const checkAlarms = () => {
      const today = new Date().toISOString().split("T")[0];

      setTodos((prev) =>
        prev.map((todo) => {
          if (!todo.completed && !todo.notified && todo.expiry <= today) {
            triggerAlarm(todo);
            return { ...todo, notified: true };
          }
          return todo;
        }),
      );
    };

    checkAlarms(); // Check immediately

    const interval = setInterval(checkAlarms, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [todos.length]); // Re-run effect when number of todos changes

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);

  const triggerAlarm = (todo: Todo) => {
    // Browser Notification
    if (notificationPermission === "granted") {
      new Notification("🚨 TODO ALARM!", {
        body: `"${todo.task}"\nExpiry: ${todo.expiry}\nIt's time!`,
        icon: "https://cdn-icons-png.flaticon.com/512/619/619034.png", // alarm icon
        tag: `todo-${todo.id}`, // prevent duplicate notifications
      });
    }

    // Voice alarm (Speech Synthesis)
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(
        `Alarm! Alarm! Your task ${todo.task} expired or is due today!`,
      );
      utterance.pitch = 1.2;
      utterance.rate = 1.1;
      window.speechSynthesis.speak(utterance);
    }

    // Loud beeping alarm sound using Web Audio API (repeating 4 times)
    try {
      const audioContext = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();

      const playBeep = (frequency: number, duration: number, delay: number) => {
        setTimeout(() => {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();

          oscillator.type = "square";
          oscillator.frequency.value = frequency;
          gain.gain.value = 0.3;

          oscillator.connect(gain);
          gain.connect(audioContext.destination);

          oscillator.start();
          setTimeout(() => {
            oscillator.stop();
          }, duration);
        }, delay);
      };

      // 4 loud beeps
      playBeep(800, 300, 0);
      playBeep(600, 300, 400);
      playBeep(800, 300, 800);
      playBeep(600, 300, 1200);
    } catch (e) {
      console.log("Audio alarm not supported");
    }
  };

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim() || !expiry) return;

    const newTodo: Todo = {
      id: Date.now(),
      task: task.trim(),
      created: new Date().toISOString().split("T")[0],
      expiry,
      completed: false,
      notified: false,
    };

    setTodos((prev) => [...prev, newTodo]);
    setTask("");
    setExpiry("");
  };

  const toggleComplete = (id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  };

  const deleteTodo = (id: number) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  };

  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  const overdueTodos = todos.filter((t) => !t.completed && t.expiry < today);

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-black text-white p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-5xl font-bold tracking-tighter">TODO ALARM</h1>
            <p className="text-slate-400 mt-2">Never miss a deadline again</p>
          </div>

          <div className="flex items-center gap-4">
            {notificationPermission !== "granted" && (
              <button
                onClick={requestNotificationPermission}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 transition rounded-xl font-medium flex items-center gap-2"
              >
                🔔 Enable Notifications
              </button>
            )}
            <div className="text-sm text-slate-500">
              {todos.length} tasks • {overdueTodos.length} overdue
            </div>
          </div>
        </div>

        {/* Add new todo form */}
        <form
          onSubmit={addTodo}
          className="bg-slate-900 border border-slate-700 rounded-3xl p-8 mb-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7">
              <label className="block text-sm text-slate-400 mb-2">
                What needs to be done?
              </label>
              <input
                type="text"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="Finish project proposal..."
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-lg focus:outline-none focus:border-amber-500 transition"
                required
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-sm text-slate-400 mb-2">
                Expiry Date
              </label>
              <input
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-lg focus:outline-none focus:border-amber-500 transition"
                required
              />
            </div>

            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full bg-white text-black hover:bg-amber-400 hover:text-black font-semibold py-4 rounded-2xl transition text-lg flex items-center justify-center gap-2"
              >
                Add Task
              </button>
            </div>
          </div>
        </form>

        {/* Todo List */}
        <div className="bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-700 flex items-center justify-between">
            <h2 className="font-semibold text-xl">Your Tasks</h2>
            <div className="text-xs uppercase tracking-widest text-slate-500">
              Serial • Task • Created • Expiry • Status
            </div>
          </div>

          {todos.length === 0 ? (
            <div className="p-20 text-center">
              <div className="mx-auto w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-6">
                📋
              </div>
              <p className="text-slate-400 text-lg">
                No tasks yet. Add one above!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700">
              {todos.map((todo, index) => {
                const isOverdue = !todo.completed && todo.expiry < today;
                const isDueToday = !todo.completed && todo.expiry === today;

                return (
                  <div
                    key={todo.id}
                    className={`px-8 py-6 flex items-center gap-6 group transition-all ${
                      todo.completed ? "opacity-60" : ""
                    } ${isOverdue ? "bg-red-950/30" : isDueToday ? "bg-amber-950/30" : ""}`}
                  >
                    {/* Serial */}
                    <div className="w-10 text-2xl font-mono text-slate-500 shrink-0">
                      {(index + 1).toString().padStart(2, "0")}
                    </div>

                    {/* Task */}
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-lg ${
                          todo.completed
                            ? "line-through text-slate-500"
                            : "text-white"
                        }`}
                      >
                        {todo.task}
                      </p>
                    </div>

                    {/* Created */}
                    <div className="hidden md:block w-32 text-sm text-slate-500">
                      {todo.created}
                    </div>

                    {/* Expiry */}
                    <div className="w-32 text-sm font-medium">
                      <span
                        className={`px-4 py-1 rounded-full text-xs font-mono ${
                          isOverdue
                            ? "bg-red-500/20 text-red-400"
                            : isDueToday
                              ? "bg-amber-500/20 text-amber-400"
                              : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {todo.expiry}
                      </span>
                    </div>

                    {/* Status */}
                    <div className="w-28">
                      {todo.completed ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 text-sm">
                          <span className="w-2 h-2 bg-emerald-400 rounded-full"></span>
                          Done
                        </span>
                      ) : isOverdue ? (
                        <span className="inline-flex items-center gap-1.5 text-red-400 text-sm font-medium">
                          <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></span>
                          OVERDUE
                        </span>
                      ) : isDueToday ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-400 text-sm">
                          <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
                          Due today
                        </span>
                      ) : (
                        <span className="text-slate-500 text-sm">Pending</span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                      <button
                        onClick={() => toggleComplete(todo.id)}
                        className={`px-5 py-2 rounded-2xl text-sm font-medium transition ${
                          todo.completed
                            ? "bg-slate-700 hover:bg-slate-600"
                            : "bg-emerald-600 hover:bg-emerald-500"
                        }`}
                      >
                        {todo.completed ? "Undo" : "✓ Done"}
                      </button>
                      <button
                        onClick={() => deleteTodo(todo.id)}
                        className="px-5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-2xl text-sm font-medium transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="mt-8 text-center text-xs text-slate-500">
          Alarms trigger automatically when the expiry date arrives.
          <br />
          Notifications + voice + loud beeps • Data saved in your browser
        </div>
      </div>
    </div>
  );
}
