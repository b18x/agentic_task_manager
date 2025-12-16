import React, { useState, useEffect } from 'react';
import { X, Trash2, ChevronUp, ChevronDown, Clock, Check, Plus, AlignLeft, Bot, User, FileText, Mail, Calendar as CalendarIcon, Search } from 'lucide-react';
import { Task, Subtask, SubtaskType, AgentAction } from '../types';

interface PlanOverlayProps {
  isOpen: boolean;
  task: Task | null;
  onClose: () => void;
  onSave: (taskId: string, newSubtasks: Subtask[]) => void;
}

const ACTION_OPTIONS: { value: AgentAction; label: string; icon: React.ElementType }[] = [
  { value: 'DRAFT_DOC', label: 'Draft Doc', icon: FileText },
  { value: 'DRAFT_EMAIL', label: 'Draft Email', icon: Mail },
  { value: 'SCHEDULE_MEETING', label: 'Schedule', icon: CalendarIcon },
  { value: 'RESEARCH', label: 'Research', icon: Search },
];

export const PlanOverlay: React.FC<PlanOverlayProps> = ({ isOpen, task, onClose, onSave }) => {
  const [localSubtasks, setLocalSubtasks] = useState<Subtask[]>([]);

  // Sync state when task opens
  useEffect(() => {
    if (task) {
      setLocalSubtasks(task.subtasks);
    }
  }, [task, isOpen]);

  if (!isOpen || !task) return null;

  const updateField = (id: string, field: keyof Subtask, value: any) => {
    setLocalSubtasks(prev => prev.map(st => st.id === id ? { ...st, [field]: value } : st));
  };

  const toggleType = (id: string, currentType: SubtaskType) => {
    const newType = currentType === 'HUMAN' ? 'AGENT' : 'HUMAN';
    const newAction = newType === 'AGENT' ? 'DRAFT_DOC' : undefined; // Default action
    setLocalSubtasks(prev => prev.map(st => 
      st.id === id ? { ...st, type: newType, action: newAction } : st
    ));
  };

  const handleAdd = () => {
    setLocalSubtasks(prev => [...prev, {
      id: crypto.randomUUID(),
      title: '',
      description: '',
      duration: '',
      type: 'HUMAN',
      completed: false
    }]);
  };

  const handleDelete = (id: string) => {
    setLocalSubtasks(prev => prev.filter(st => st.id !== id));
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const newSubtasks = [...localSubtasks];
    if (direction === 'up' && index > 0) {
      [newSubtasks[index], newSubtasks[index - 1]] = [newSubtasks[index - 1], newSubtasks[index]];
    } else if (direction === 'down' && index < newSubtasks.length - 1) {
      [newSubtasks[index], newSubtasks[index + 1]] = [newSubtasks[index + 1], newSubtasks[index]];
    }
    setLocalSubtasks(newSubtasks);
  };

  const handleSave = () => {
    onSave(task.id, localSubtasks);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />

      {/* Container */}
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-8 border-b border-gray-100 flex-shrink-0">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 leading-tight">{task.title || 'Untitled Plan'}</h1>
              <p className="text-gray-500 mt-2 text-lg">Strategic Planning & Assignment</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
          <div className="space-y-4">
            {localSubtasks.map((st, index) => {
              const isAgent = st.type === 'AGENT';
              const ActionIcon = st.action ? ACTION_OPTIONS.find(o => o.value === st.action)?.icon : null;

              return (
                <div 
                  key={st.id} 
                  className={`
                    relative p-5 rounded-xl border shadow-sm flex items-start gap-4 group transition-all
                    ${isAgent 
                      ? 'bg-indigo-50/30 border-indigo-200 hover:border-indigo-300' 
                      : 'bg-white border-gray-200 hover:border-google-blue/30'}
                  `}
                >
                  {/* Left Accent Bar */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl ${isAgent ? 'bg-indigo-500' : 'bg-gray-300'}`} />

                  {/* Icon / Type Switcher */}
                  <div className="flex flex-col items-center gap-2 mt-1">
                     <button
                        onClick={() => toggleType(st.id, st.type)}
                        className={`
                          w-10 h-10 rounded-full flex items-center justify-center transition-colors shadow-sm border
                          ${isAgent ? 'bg-indigo-100 text-indigo-600 border-indigo-200' : 'bg-gray-100 text-gray-500 border-gray-200'}
                        `}
                        title={`Switch to ${isAgent ? 'Human' : 'Agent'}`}
                     >
                        {isAgent ? <Bot size={20} /> : <User size={20} />}
                     </button>
                     <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                        {st.type}
                     </span>
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 space-y-3 pl-2">
                    {/* Header Row: Title & Action Selector */}
                    <div className="flex items-start justify-between gap-3">
                        <input 
                          value={st.title}
                          onChange={(e) => updateField(st.id, 'title', e.target.value)}
                          placeholder="Step Title"
                          className="flex-1 text-lg text-gray-900 placeholder-gray-400 outline-none bg-transparent font-semibold"
                        />
                        
                        {/* Agent Action Dropdown */}
                        {isAgent && (
                          <div className="relative group/dropdown">
                             <div className="flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold border border-indigo-200 cursor-pointer">
                                {ActionIcon && <ActionIcon size={12} />}
                                <span>{ACTION_OPTIONS.find(o => o.value === st.action)?.label || 'Action'}</span>
                                <ChevronDown size={12} />
                             </div>
                             {/* Dropdown Menu */}
                             <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 hidden group-hover/dropdown:block z-10">
                                {ACTION_OPTIONS.map(opt => (
                                  <button
                                    key={opt.value}
                                    onClick={() => updateField(st.id, 'action', opt.value)}
                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 flex items-center gap-2"
                                  >
                                    <opt.icon size={14} />
                                    {opt.label}
                                  </button>
                                ))}
                             </div>
                          </div>
                        )}
                    </div>
                    
                    {/* Description Input */}
                    <div className="flex gap-2 items-start">
                      <AlignLeft size={16} className="text-gray-400 mt-1 flex-shrink-0" />
                      <div className="flex-1">
                         <textarea 
                           value={st.description || ''}
                           onChange={(e) => updateField(st.id, 'description', e.target.value)}
                           placeholder="Add specific details..."
                           className="w-full text-sm text-gray-600 placeholder-gray-400 outline-none bg-transparent resize-none h-auto min-h-[40px]"
                           rows={1}
                         />
                         {st.rationale && (
                           <div className="mt-1 text-xs text-gray-400 italic">
                             Using {st.type === 'AGENT' ? 'AI' : 'Human'} because: {st.rationale}
                           </div>
                         )}
                      </div>
                    </div>
                  </div>

                  <div className="h-full w-px bg-gray-100 mx-1"></div>

                  {/* Meta & Actions */}
                  <div className="flex flex-col items-end gap-3">
                    {/* Time Input */}
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 text-gray-600 text-sm font-medium w-24 border border-gray-200">
                      <Clock size={14} className="flex-shrink-0 text-gray-400" />
                      <input 
                        value={st.duration || ''}
                        onChange={(e) => updateField(st.id, 'duration', e.target.value)}
                        placeholder="30m"
                        className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-300 text-right"
                      />
                    </div>

                    <div className="flex items-center gap-1 mt-auto">
                      {/* Reorder */}
                      <div className="flex flex-col">
                        <button 
                          onClick={() => handleMove(index, 'up')}
                          disabled={index === 0}
                          className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-20 hover:bg-gray-100 rounded"
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button 
                          onClick={() => handleMove(index, 'down')}
                          disabled={index === localSubtasks.length - 1}
                          className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-20 hover:bg-gray-100 rounded"
                        >
                          <ChevronDown size={16} />
                        </button>
                      </div>

                      <button 
                        onClick={() => handleDelete(st.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add Button */}
            <button 
              onClick={handleAdd}
              className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center gap-2 text-gray-500 font-medium hover:border-google-blue hover:text-google-blue hover:bg-blue-50/50 transition-all"
            >
              <Plus size={20} />
              <span>Add Missing Step</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-white rounded-b-2xl flex justify-end gap-3 flex-shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg text-gray-600 font-medium hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 rounded-lg bg-google-blue text-white font-medium hover:bg-google-blueHover shadow-lg shadow-blue-200 transition-all flex items-center gap-2"
          >
            <Check size={18} />
            Commit Plan
          </button>
        </div>
      </div>
    </div>
  );
};