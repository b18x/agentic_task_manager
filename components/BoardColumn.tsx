import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { TaskCard } from './TaskCard';
import { Task, ColumnId } from '../types';

interface BoardColumnProps {
  id: ColumnId;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskToggle: (e: React.MouseEvent, taskId: string) => void;
  onAddTask: (columnId: ColumnId) => void;
  onDeleteTask: (e: React.MouseEvent, taskId: string) => void;
}

export const BoardColumn: React.FC<BoardColumnProps> = ({ 
  id, 
  title, 
  tasks, 
  onTaskClick, 
  onTaskToggle, 
  onAddTask,
  onDeleteTask
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  return (
    <div className="flex flex-col flex-shrink-0 w-80 h-full max-h-full">
      {/* Column Header */}
      <div className="flex items-center justify-between px-2 py-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-gray-700">{title}</h2>
          <span className="text-xs font-medium text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        
        <button
          onClick={() => onAddTask(id)}
          className="p-1 text-gray-500 hover:text-google-blue hover:bg-blue-50 rounded-full transition-colors"
          title={`Add task to ${title}`}
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Droppable Area */}
      <div
        ref={setNodeRef}
        className={`
          flex-1 p-2 rounded-2xl transition-colors duration-200 overflow-y-auto no-scrollbar pb-20
          ${isOver ? 'bg-blue-50/50 ring-2 ring-google-blue/20' : 'bg-gray-100/50'}
        `}
      >
        {tasks.map((task) => (
          <TaskCard 
            key={task.id} 
            task={task} 
            onClick={onTaskClick}
            onToggleComplete={onTaskToggle}
            onDelete={onDeleteTask}
          />
        ))}
        
        {tasks.length === 0 && !isOver && (
          <button 
            onClick={() => onAddTask(id)}
            className="w-full h-32 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl m-0 hover:border-google-blue/50 hover:bg-blue-50/30 transition-all group cursor-pointer"
          >
            <Plus size={24} className="text-gray-300 group-hover:text-google-blue mb-2 transition-colors" />
            <span className="text-sm text-gray-400 font-medium group-hover:text-google-blue transition-colors">Add Task</span>
          </button>
        )}
      </div>
    </div>
  );
};