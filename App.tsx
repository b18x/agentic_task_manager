import React, { useState } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors, closestCorners } from '@dnd-kit/core';
import { Plus } from 'lucide-react';

import { Task, ColumnId, COLUMNS, Subtask, Attachment } from './types';
import { BoardColumn } from './components/BoardColumn';
import { Sidebar } from './components/Sidebar';
import { TaskCard } from './components/TaskCard';
import { PlanOverlay } from './components/PlanOverlay';
import { generateSubtasks } from './geminiService';

// Dummy Initial Data
const INITIAL_TASKS: Task[] = [
  {
    id: '1',
    columnId: 'Backlog',
    title: 'Design system research',
    description: 'Look into Material Design 3 specs.',
    completed: false,
    subtasks: [],
    attachments: [],
    createdAt: Date.now()
  },
  {
    id: '2',
    columnId: 'ToDoPrivate',
    title: 'Buy groceries',
    description: 'Milk, eggs, bread.',
    dueDate: new Date().toISOString().split('T')[0],
    completed: false,
    subtasks: [
      { id: 'st1', title: 'Check fridge', completed: true, type: 'HUMAN' },
      { id: 'st2', title: 'Go to store', completed: false, type: 'HUMAN' }
    ],
    attachments: [],
    createdAt: Date.now()
  },
  {
    id: '3',
    columnId: 'Doing',
    title: 'Implement drag and drop',
    description: 'Use dnd-kit for smooth interactions.',
    completed: false,
    subtasks: [],
    attachments: [],
    createdAt: Date.now()
  }
];

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [activeTask, setActiveTask] = useState<Task | null>(null); // For Sidebar
  const [draggedTask, setDraggedTask] = useState<Task | null>(null); // For DragOverlay
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPlanMode, setIsPlanMode] = useState(false);

  // Dnd Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // Prevent accidental drags when clicking
      },
    })
  );

  // --- Handlers ---

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find(t => t.id === active.id);
    if (task) setDraggedTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) {
      setDraggedTask(null);
      return;
    }

    const activeId = active.id;
    const overId = over.id as string; // This will be the ColumnId because we dropped on the column container

    // Find the task
    const taskIndex = tasks.findIndex(t => t.id === activeId);
    if (taskIndex === -1) return;

    // Check if dropped on a valid column
    const isValidColumn = COLUMNS.some(col => col.id === overId);

    if (isValidColumn && tasks[taskIndex].columnId !== overId) {
      const newTasks = [...tasks];
      newTasks[taskIndex] = {
        ...newTasks[taskIndex],
        columnId: overId as ColumnId
      };
      setTasks(newTasks);
    }

    setDraggedTask(null);
  };

  const handleTaskClick = (task: Task) => {
    setActiveTask(task);
    setIsSidebarOpen(true);
  };

  const handleTaskToggle = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation(); // Prevent opening sidebar
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, completed: !t.completed } : t
    ));
    
    // If the active task is the one being toggled, update it too to keep sidebar in sync
    if (activeTask && activeTask.id === taskId) {
      setActiveTask(prev => prev ? { ...prev, completed: !prev.completed } : null);
    }
  };

  const handleTaskUpdate = (updatedTask: Task) => {
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    setActiveTask(updatedTask); // Keep local state fresh
  };

  const handleTaskDelete = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    if (activeTask?.id === taskId) {
      setIsSidebarOpen(false);
      setActiveTask(null);
    }
  };
  
  const handleTaskDeleteEvent = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this task?')) {
      handleTaskDelete(taskId);
    }
  };

  const createNewTask = (columnId: ColumnId = 'Backlog') => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      columnId: columnId,
      title: '',
      description: '',
      completed: false,
      subtasks: [],
      attachments: [],
      createdAt: Date.now()
    };
    setTasks([...tasks, newTask]);
    setActiveTask(newTask);
    setIsSidebarOpen(true);
  };

  const handleRequestAnalysis = async (taskId: string, title: string, description: string, attachments: Attachment[]) => {
    // Optimistic Update: Set analyzing state
    const taskToUpdate = tasks.find(t => t.id === taskId);
    if (!taskToUpdate) return;
    
    // If already analyzing or has subtasks, skip
    if (taskToUpdate.isAnalyzing || taskToUpdate.subtasks.length > 0) return;

    const optimisticTask = { ...taskToUpdate, isAnalyzing: true };
    setTasks(prev => prev.map(t => t.id === taskId ? optimisticTask : t));
    setActiveTask(optimisticTask);

    try {
      const generatedSubtasks = await generateSubtasks(title, description, attachments);
      
      const newSubtasks: Subtask[] = generatedSubtasks.map(gs => ({
        id: crypto.randomUUID(),
        title: gs.title,
        description: gs.description,
        duration: gs.duration,
        type: gs.type || 'HUMAN',
        action: gs.action,
        rationale: gs.rationale,
        completed: false
      }));

      // Update with results
      setTasks(prev => {
        return prev.map(t => {
          if (t.id === taskId) {
            // Only add if subtasks are still empty (avoid overwriting user work if they started typing)
            if (t.subtasks.length === 0) {
              return { ...t, isAnalyzing: false, subtasks: newSubtasks };
            } else {
              return { ...t, isAnalyzing: false };
            }
          }
          return t;
        });
      });

      // Update active task if it's still open
      setActiveTask(prev => {
        if (prev && prev.id === taskId) {
           if (prev.subtasks.length === 0) {
              return { ...prev, isAnalyzing: false, subtasks: newSubtasks };
           } else {
              return { ...prev, isAnalyzing: false };
           }
        }
        return prev;
      });

      // Auto-open Plan Mode if successful and we have results
      if (newSubtasks.length > 0) {
        setIsPlanMode(true);
      }

    } catch (error) {
      console.error("Analysis failed", error);
      // Revert analyzing state
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isAnalyzing: false } : t));
      if (activeTask && activeTask.id === taskId) {
        setActiveTask({ ...activeTask, isAnalyzing: false });
      }
    }
  };

  const handlePlanCommit = (taskId: string, newSubtasks: Subtask[]) => {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, subtasks: newSubtasks } : t));
      // Also update active task if needed to keep sidebar in sync immediately
      if (activeTask && activeTask.id === taskId) {
          setActiveTask(prev => prev ? { ...prev, subtasks: newSubtasks } : null);
      }
  };

  return (
    <div className="flex flex-col h-screen bg-google-bg text-gray-900 font-sans overflow-hidden">
      
      {/* App Bar */}
      <header className="flex items-center px-6 h-16 bg-white border-b border-gray-200 flex-shrink-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-google-blue flex items-center justify-center text-white font-bold text-lg">
            K
          </div>
          <h1 className="text-xl font-normal text-gray-700">Tasks Board</h1>
        </div>
        <div className="ml-auto">
             {/* Add user avatar or settings here if needed */}
        </div>
      </header>

      {/* Main Board Area */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden">
        <DndContext 
          sensors={sensors} 
          collisionDetection={closestCorners} 
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="h-full flex px-6 pb-4 pt-6 gap-6 min-w-max">
            {COLUMNS.map(col => (
              <BoardColumn
                key={col.id}
                id={col.id}
                title={col.title}
                tasks={tasks.filter(t => t.columnId === col.id)}
                onTaskClick={handleTaskClick}
                onTaskToggle={handleTaskToggle}
                onAddTask={createNewTask}
                onDeleteTask={handleTaskDeleteEvent}
              />
            ))}
          </div>

          {/* Drag Overlay for smooth visual feedback */}
          <DragOverlay>
            {draggedTask ? (
               <div className="opacity-90 rotate-2 cursor-grabbing">
                  <TaskCard 
                    task={draggedTask} 
                    onClick={() => {}} 
                    onToggleComplete={() => {}}
                    onDelete={() => {}} 
                  />
               </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* Floating Action Button (FAB) */}
      <button
        onClick={() => createNewTask('Backlog')}
        className="fixed bottom-8 right-8 w-14 h-14 bg-white text-google-blue hover:bg-blue-50 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center z-30 border border-blue-100 group"
      >
        <Plus size={32} strokeWidth={2} className="group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* Task Detail Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        task={activeTask}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
        onAnalyze={handleRequestAnalysis}
        onOpenPlan={() => setIsPlanMode(true)}
      />

      {/* Focus Mode Overlay */}
      <PlanOverlay 
        isOpen={isPlanMode} 
        task={activeTask} 
        onClose={() => setIsPlanMode(false)}
        onSave={handlePlanCommit}
      />
    </div>
  );
};

export default App;