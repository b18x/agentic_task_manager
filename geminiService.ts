import { GoogleGenAI } from "@google/genai";
import { Attachment, SubtaskType, AgentAction } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface GeneratedSubtask {
  title: string;
  description: string;
  duration: string;
  type: SubtaskType;
  action?: AgentAction;
  rationale?: string;
}

export async function generateSubtasks(
  taskTitle: string, 
  taskDescription: string, 
  attachments: Attachment[]
): Promise<GeneratedSubtask[]> {
  try {
    // Construct the parts for the model
    const parts: any[] = [];

    // 1. Add System Instructions & Context as Text
    let prompt = `You are an intelligent workflow orchestrator with access to Google Workspace capabilities. 
    Your goal is to break down the following task into 3-6 actionable subtasks and assign them to either a HUMAN or an AGENT.
    
    Context:
    Task Title: ${taskTitle}
    Task Description: ${taskDescription || "No specific description provided."}
    
    Logic for Assignment:
    - Assign AGENT if the step involves writing drafts (Docs, Emails), scheduling meetings, summarizing attached data, or internet research.
    - Assign HUMAN if the step involves physical actions, high-stakes strategic decisions, phone calls, or personal interactions.

    For each subtask, provide:
    1. title: Concise Title.
    2. description: Brief, actionable details (1 sentence).
    3. duration: Estimated time (e.g., "15m", "1h").
    4. type: Strictly "HUMAN" or "AGENT".
    5. action: If type is AGENT, strictly one of: "DRAFT_DOC", "DRAFT_EMAIL", "SCHEDULE_MEETING", "RESEARCH". If type is HUMAN, strictly null.
    6. rationale: A short sentence explaining why this was assigned to Human/Agent (e.g., "Requires calendar access").

    Return the result strictly as a JSON array of objects. Do not include any markdown formatting.`;

    if (attachments.length > 0) {
      prompt += `\n\nRefer to the attached documents for context.`;
    }

    parts.push({ text: prompt });

    // 2. Add Attachments (Images/PDFs)
    attachments.forEach(att => {
      // Strip the data URL prefix (e.g., "data:image/png;base64,")
      const base64Data = att.data.split(',')[1];
      if (base64Data) {
        parts.push({
          inlineData: {
            mimeType: att.type,
            data: base64Data
          }
        });
      }
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) return [];

    // Cleanup Markdown if present
    const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
    
    let subtasks: GeneratedSubtask[] = [];
    try {
      subtasks = JSON.parse(cleanedText);
    } catch (e) {
      console.warn("Failed to parse JSON directly, attempting fallback cleanup", e);
      const start = cleanedText.indexOf('[');
      const end = cleanedText.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        subtasks = JSON.parse(cleanedText.substring(start, end + 1));
      }
    }
    
    if (Array.isArray(subtasks)) {
      return subtasks;
    }
    return [];
  } catch (error) {
    console.error("Error generating subtasks:", error);
    return [];
  }
}