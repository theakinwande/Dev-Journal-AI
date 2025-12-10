import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { AIPanel } from './components/AIPanel';
import { Note } from './types';
import { analyzeNote, findRelatedNotes } from './services/geminiService';

// Mock ID generator
const generateId = () => Math.random().toString(36).substr(2, 9);

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('dev_journal_notes');
    if (saved) {
      try {
        setNotes(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load notes", e);
      }
    } else {
      // Welcome Note
      const welcomeId = generateId();
      const welcomeNote: Note = {
        id: welcomeId,
        title: "Welcome to Dev Journal AI",
        content: "This is your new AI-powered coding brain.\n\nType your notes here. Click 'AI Organize' to auto-tag, summarize, and find connections between your thoughts.\n\nTech stack:\n- React + TypeScript\n- Gemini 2.5 Flash\n- Tailwind CSS",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: ["Welcome", "Guide"],
        summary: "A welcome guide to the Dev Journal AI application."
      };
      setNotes([welcomeNote]);
      setActiveNoteId(welcomeId);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (notes.length > 0) {
      localStorage.setItem('dev_journal_notes', JSON.stringify(notes));
    }
  }, [notes]);

  const activeNote = notes.find(n => n.id === activeNoteId) || null;

  const handleCreateNote = () => {
    const newNote: Note = {
      id: generateId(),
      title: "",
      content: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: [],
    };
    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
  };

  const handleDeleteNote = (id: string) => {
    if (confirm('Are you sure you want to delete this note?')) {
      setNotes(prev => prev.filter(n => n.id !== id));
      if (activeNoteId === id) setActiveNoteId(null);
    }
  };

  const handleUpdateNote = (id: string, updates: Partial<Note>) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const handleAnalyzeNote = useCallback(async () => {
    if (!activeNote) return;
    setIsAnalyzing(true);
    try {
      // 1. Analyze Content
      const analysis = await analyzeNote(activeNote.content);
      
      // 2. Find Related Notes (Simulating Vector Search)
      const relatedIds = await findRelatedNotes(activeNote, notes);

      handleUpdateNote(activeNote.id, {
        summary: analysis.summary,
        tags: analysis.tags,
        sentiment: analysis.sentiment,
        relatedNoteIds: relatedIds
      });
    } catch (error) {
      console.error("AI Analysis failed:", error);
      alert("Failed to analyze note. Check console for details.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [activeNote, notes]);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      <Sidebar 
        notes={notes}
        activeNoteId={activeNoteId}
        onSelectNote={setActiveNoteId}
        onCreateNote={handleCreateNote}
        onDeleteNote={handleDeleteNote}
      />
      
      {activeNote ? (
        <Editor 
          note={activeNote}
          onUpdate={handleUpdateNote}
          isAnalyzing={isAnalyzing}
          onAnalyze={handleAnalyzeNote}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-slate-950 text-slate-600">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto mb-4 opacity-20" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            <p>Select a note or create a new one to get started.</p>
          </div>
        </div>
      )}
      
      <AIPanel 
        activeNote={activeNote} 
        allNotes={notes}
        onSelectNote={setActiveNoteId}
      />
    </div>
  );
}