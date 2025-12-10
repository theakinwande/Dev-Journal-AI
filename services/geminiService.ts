import { GoogleGenAI, Type } from "@google/genai";
import { Note, AIAnalysisResult, ChatMessage } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Analyze a single note to generate metadata
export const analyzeNote = async (noteContent: string): Promise<AIAnalysisResult> => {
  if (!noteContent || noteContent.length < 10) {
    throw new Error("Note content too short for analysis");
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Analyze the following developer journal entry. 
    Provide a brief summary (max 30 words).
    Extract up to 5 relevant technical tags (e.g., "React", "Bugfix", "Architecture").
    Determine the sentiment/mood of the developer.
    Identify 3 key technical concepts mentioned.
    
    Journal Entry:
    "${noteContent}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          sentiment: { type: Type.STRING, enum: ['positive', 'neutral', 'negative', 'frustrated', 'eureka'] },
          relatedConcepts: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["summary", "tags", "sentiment", "relatedConcepts"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  // Ensure we get a valid JSON string even if the model adds markdown blocks (though responseMimeType usually prevents this)
  const jsonStr = text.startsWith('```json') ? text.replace(/^```json\n|```$/g, '') : text;
  return JSON.parse(jsonStr) as AIAnalysisResult;
};

// Simulate Vector Search / Smart Linking by asking Gemini to find relationships
export const findRelatedNotes = async (currentNote: Note, allNotes: Note[]): Promise<string[]> => {
  if (allNotes.length <= 1) return [];

  // Filter out current note
  const potentialMatches = allNotes.filter(n => n.id !== currentNote.id);
  
  // Create a minified representation for the context window
  const notesContext = potentialMatches.map(n => ({
    id: n.id,
    title: n.title,
    summary: n.summary || n.content.substring(0, 100),
    tags: n.tags
  }));

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `I have a current note and a database of existing notes.
    Identify up to 3 existing notes that are semantically related to the current note (e.g., share same tech stack, similar bug, or related project).
    Return ONLY the IDs of the related notes.
    
    Current Note:
    Title: ${currentNote.title}
    Content: ${currentNote.content}
    Tags: ${currentNote.tags.join(', ')}
    
    Existing Notes Database:
    ${JSON.stringify(notesContext)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          relatedIds: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });

  const text = response.text;
  if (!text) return [];
  try {
    const result = JSON.parse(text);
    return result.relatedIds || [];
  } catch (e) {
    console.error("Failed to parse related notes", e);
    return [];
  }
};

export const streamChatWithJournal = async function* (
  query: string,
  allNotes: Note[],
  chatHistory: ChatMessage[]
) {
  // RAG: Construct context from notes
  // Limit context to prevent token overflow, prioritizing recent notes
  const context = allNotes
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 20)
    .map(n => `[ID: ${n.id}] Date: ${n.updatedAt.split('T')[0]} Title: ${n.title}\nContent: ${n.content.substring(0, 800)}`)
    .join("\n---\n");

  const systemInstruction = `You are "Dev Journal AI". You have access to the user's developer notes (provided below).
  Answer the user's question based on their notes. 
  - If the answer is in the notes, cite the note title or date.
  - If the answer isn't in the notes, use your general coding knowledge but explicitly mention that it's not in their journal.
  - Be concise and technical.

  User Notes Database:
  ${context}
  `;

  // Convert app history to API history format
  const history = chatHistory.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  }));

  const chat = ai.chats.create({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemInstruction,
    },
    history: history
  });

  const result = await chat.sendMessageStream({ message: query });
  
  for await (const chunk of result) {
    yield chunk.text || "";
  }
};
