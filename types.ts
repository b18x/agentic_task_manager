export type ColumnId = 'Backlog' | 'ToDoPrivate' | 'ToDoWork' | 'Waiting' | 'Doing';

export const COLUMNS: { id: ColumnId; title: string }[] = [
  { id: 'Backlog', title: 'Backlog' },
  { id: 'ToDoPrivate', title: 'To-Do (Private)' },
  { id: 'ToDoWork', title: 'To-Do (Work)' },
  { id: 'Waiting', title: 'Waiting' },
  { id: 'Doing', title: 'Doing' },
];

export type SubtaskType = 'HUMAN' | 'AGENT';

export type AgentAction = 'DRAFT_DOC' | 'DRAFT_EMAIL' | 'SCHEDULE_MEETING' | 'RESEARCH';

export interface Subtask {
  id: string;
  title: string;
  description?: string;
  duration?: string;
  completed: boolean;
  type: SubtaskType;      // New field
  action?: AgentAction;   // New field (optional, mostly for Agent tasks)
  rationale?: string;     // New field
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  data: string; // Base64 string
}

export interface Task {
  id: string;
  columnId: ColumnId;
  title: string;
  description: string;
  dueDate?: string; // ISO string
  completed: boolean;
  subtasks: Subtask[];
  attachments: Attachment[];
  createdAt: number;
  isAnalyzing?: boolean;
}