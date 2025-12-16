import React, { useEffect, useState, useRef } from 'react';
import { X, Trash2, Calendar, Plus, Check, Sparkles, Maximize2, Paperclip, FileText } from 'lucide-react';
import { Task, Subtask, Attachment } from '../types';

interface SidebarProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedTask: Task) => void;
  onDelete: (taskId: string) => void;
  onAnalyze: (taskId: string, title: string, description: string, attachments: Attachment[]) => void;
  onOpenPlan: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ task, isOpen, onClose, onUpdate, onDelete, onAnalyze, onOpenPlan }) => {
  const [localTask, setLocalTask] = useState<Task | null>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync props to local state when task changes
  useEffect(() => {
    setLocalTask(task);
  }, [task]);

  // Adjust textarea height automatically
  useEffect(() => {
    if (titleInputRef.current) {
      titleInputRef.current.style.height = 'auto';
      titleInputRef.current.style.height = titleInputRef.current.scrollHeight + 'px';
    }
  }, [localTask?.title]);

  if (!localTask) return null;

  const handleChange = (field: keyof Task, value: any) => {
    const updated = { ...localTask, [field]: value };
    setLocalTask(updated);
    onUpdate(updated);
  };

  const handleManualAnalyze = () => {
    if (localTask.title.trim() && !localTask.isAnalyzing) {
        onAnalyze(localTask.id, localTask.title, localTask.description, localTask.attachments || []);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();

    reader.onload = (event) => {
      if (event.target?.result) {
        const newAttachment: Attachment = {
          id: crypto.randomUUID(),
          name: file.name,
          type: file.type,
          data: event.target.result as string
        };
        const currentAttachments = localTask.attachments || [];
        handleChange('attachments', [...currentAttachments, newAttachment]);
      }
    };
    reader.readAsDataURL(file);
    // Reset input
    e.target.value = '';
  };

  const removeAttachment = (attId: string) => {
    const currentAttachments = localTask.attachments || [];
    handleChange('attachments', currentAttachments.filter(a => a.id !== attId));
  };

  const addSubtask = () => {
    const newSubtask: Subtask = {
      id: crypto.randomUUID(),
      title: '',
      completed: false,
      type: 'HUMAN'
    };
    const updatedSubtasks = [...localTask.subtasks, newSubtask];
    handleChange('subtasks', updatedSubtasks);
  };

  const toggleSubtask = (subtaskId: string) => {
    const updatedSubtasks = localTask.subtasks.map(st => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    handleChange('subtasks', updatedSubtasks);
  };

  const updateSubtaskTitle = (subtaskId: string, title: string) => {
    const updatedSubtasks = localTask.subtasks.map(st => 
      st.id === subtaskId ? { ...st, title } : st
    );
    handleChange('subtasks', updatedSubtasks);
  };

  const deleteSubtask = (subtaskId: string) => {
    const updatedSubtasks = localTask.subtasks.filter(st => st.id !== subtaskId);
    handleChange('subtasks', updatedSubtasks);
  };

  const handleDeleteTask = () => {
    if (confirm('Delete this task forever?')) {
      onDelete(localTask.id);
      onClose();
    }
  };

  return (
    <>
      {/* Overlay */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className={`
        fixed inset-y-0 right-0 w-full sm:w-[420px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        
        {/* Header Actions */}
        <div className="px-4 py-3 border-b flex items-center justify-between bg-white shrink-0">
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
            <X size={20} />
          </button>
          <div className="flex gap-2">
             <button 
              onClick={handleDeleteTask}
              className="p-2 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-full transition-colors"
              title="Delete Task"
            >
              <Trash2 size={20} />
            </button>
            <button 
              onClick={() => handleChange('completed', !localTask.completed)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${localTask.completed ? 'border-google-blue text-google-blue bg-blue-50' : 'bg-google-blue text-white border-transparent'}`}
            >
              {localTask.completed ? 'Completed' : 'Mark Complete'}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Title Section */}
          <div>
            <textarea
              ref={titleInputRef}
              value={localTask.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Enter title"
              className="w-full text-2xl font-normal text-gray-900 placeholder-gray-400 outline-none resize-none bg-transparent overflow-hidden leading-tight"
              rows={1}
            />
          </div>

          {/* Details Section */}
          <div className="flex gap-4">
            <div className="mt-1 text-gray-400">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </div>
            <textarea
              value={localTask.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Add details"
              className="flex-1 text-sm text-gray-700 placeholder-gray-500 outline-none resize-none min-h-[100px] bg-transparent leading-relaxed"
            />
          </div>

          {/* Attachments Section */}
          <div className="flex items-start gap-4">
            <div className="mt-1 text-gray-400">
              <Paperclip size={20} />
            </div>
            <div className="flex-1">
               <div className="flex flex-wrap gap-2 mb-2">
                 {(localTask.attachments || []).map(att => (
                   <div key={att.id} className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-md border border-gray-200 text-xs text-gray-700">
                     <FileText size={12} />
                     <span className="truncate max-w-[150px]">{att.name}</span>
                     <button onClick={() => removeAttachment(att.id)} className="hover:text-red-500 ml-1"><X size={12} /></button>
                   </div>
                 ))}
               </div>
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleFileUpload} 
                 className="hidden" 
                 accept="image/*,application/pdf,text/plain"
               />
               <button 
                onClick={() => fileInputRef.current?.click()}
                className="text-sm text-google-blue hover:underline"
               >
                 Add attachment
               </button>
            </div>
          </div>

          {/* Date Picker */}
          <div className="flex items-center gap-4">
            <div className="text-gray-400">
              <Calendar size={20} />
            </div>
            <input
              type="date"
              value={localTask.dueDate || ''}
              onChange={(e) => handleChange('dueDate', e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 focus:border-google-blue outline-none"
            />
          </div>

          {/* Subtasks */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium text-gray-500">Subtasks</h4>
                {localTask.isAnalyzing ? (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-google-blue animate-pulse">
                        <Sparkles size={12} />
                        <span>AI is planning...</span>
                    </div>
                ) : (localTask.subtasks.length > 0 && (
                  <button
                    onClick={onOpenPlan}
                    className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md transition-colors"
                  >
                    <Maximize2 size={12} />
                    <span>Focus Mode</span>
                  </button>
                ))}
            </div>

            {/* AI Generator Button - Only show if no subtasks */}
            {localTask.subtasks.length === 0 && !localTask.isAnalyzing && (
              <button
                onClick={handleManualAnalyze}
                className="w-full flex items-center justify-center gap-2 py-3 mb-4 bg-gradient-to-r from-google-blue to-indigo-600 text-white rounded-xl shadow-md hover:shadow-lg transition-all active:scale-[0.98] group"
              >
                <Sparkles size={18} className="group-hover:rotate-12 transition-transform" />
                <span className="font-medium">Generate AI Plan</span>
              </button>
            )}
            
            <div className="space-y-2">
              {localTask.subtasks.map((st) => (
                <div key={st.id} className="group flex items-center gap-3">
                  <div 
                    onClick={() => toggleSubtask(st.id)}
                    className={`
                       flex-shrink-0 w-4 h-4 rounded-full border flex items-center justify-center cursor-pointer transition-colors
                       ${st.completed ? 'bg-google-blue border-google-blue' : 'border-gray-400 hover:border-google-blue'}
                    `}
                  >
                     {st.completed && <Check size={10} className="text-white" />}
                  </div>
                  <div className="flex-1 flex flex-col">
                    <input 
                      value={st.title}
                      onChange={(e) => updateSubtaskTitle(st.id, e.target.value)}
                      placeholder="Subtask title"
                      className={`flex-1 bg-transparent text-sm outline-none border-b border-transparent focus:border-gray-200 py-1 ${st.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}
                    />
                    {st.description && (
                      <span className="text-xs text-gray-400 truncate">{st.description}</span>
                    )}
                  </div>
                  <button 
                    onClick={() => deleteSubtask(st.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>

            <button 
              onClick={addSubtask}
              disabled={localTask.isAnalyzing}
              className={`flex items-center gap-2 text-sm font-medium mt-2 px-1 ${localTask.isAnalyzing ? 'text-gray-300 cursor-not-allowed' : 'text-google-blue hover:text-google-blueHover'}`}
            >
              <Plus size={16} /> Add subtask
            </button>
          </div>

        </div>

        <div className="p-4 border-t text-xs text-center text-gray-400">
           Edited {new Date(localTask.createdAt).toLocaleDateString()}
        </div>
      </div>
    </>
  );
};