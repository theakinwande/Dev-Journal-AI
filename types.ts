export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  summary?: string;
  sentiment?: 'positive' | 'neutral' | 'negative' | 'frustrated' | 'eureka';
  relatedNoteIds?: string[]; // IDs of notes linked by AI
}

export interface AIAnalysisResult {
  summary: string;
  tags: string[];
  sentiment: Note['sentiment'];
  relatedConcepts: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
