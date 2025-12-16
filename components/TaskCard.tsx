import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Calendar, Check, Trash2 } from 'lucide-react';
import { Task } from '../types';

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
  onToggleComplete: (e: React.MouseEvent, taskId: string) => void;
  onDelete: (e: React.MouseEvent, taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick, onToggleComplete, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  // Format date simply
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onClick(task)}
      className={`
        group relative flex flex-col gap-2 p-4 mb-3 rounded-2xl border transition-all duration-200 cursor-pointer select-none
        ${isDragging ? 'opacity-50 z-50 shadow-xl scale-105 rotate-2 bg-white' : 'bg-white shadow-sm hover:shadow-md border-transparent hover:border-google-border'}
        ${task.completed ? 'bg-gray-50' : 'bg-white'}
      `}
    >
      <div className="flex items-start gap-3">
        {/* Circular Checkbox */}
        <div
          onClick={(e) => onToggleComplete(e, task.id)}
          className={`
            mt-1 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors cursor-pointer z-10
            ${task.completed ? 'bg-google-blue border-google-blue' : 'border-gray-400 hover:border-google-blue'}
          `}
        >
          {task.completed && <Check size={12} className="text-white" strokeWidth={3} />}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <h3 className={`
              text-[15px] font-medium leading-tight truncate transition-all flex-1
              ${task.completed ? 'text-gray-400 line-through' : 'text-gray-800'}
            `}>
              {task.title || "Untitled Task"}
            </h3>
            
            {/* Delete Button (Visible on Hover) */}
            <button
              onClick={(e) => onDelete(e, task.id)}
              className="opacity-0 group-hover:opacity-100 p-1 -mt-1 -mr-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
              title="Delete task"
            >
              <Trash2 size={16} />
            </button>
          </div>
          
          {/* Metadata Row */}
          <div className="flex items-center gap-2 mt-2">
            {task.dueDate && (
              <div className={`
                flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border
                ${task.completed 
                  ? 'text-gray-400 border-gray-100 bg-transparent' 
                  : 'text-google-gray border-gray-200 bg-gray-50'}
              `}>
                <Calendar size={10} />
                <span>{formatDate(task.dueDate)}</span>
              </div>
            )}
            
            {task.subtasks.length > 0 && (
              <span className="text-xs text-gray-400 font-medium">
                 {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};