import React, { useEffect, useState } from 'react';
import { Note } from '../types';

interface EditorProps {
  note: Note;
  onUpdate: (id: string, updates: Partial<Note>) => void;
  isAnalyzing: boolean;
  onAnalyze: () => void;
}

export const Editor: React.FC<EditorProps> = ({ note, onUpdate, isAnalyzing, onAnalyze }) => {
  const [localTitle, setLocalTitle] = useState(note.title);
  const [localContent, setLocalContent] = useState(note.content);

  // Sync when note prop changes
  useEffect(() => {
    setLocalTitle(note.title);
    setLocalContent(note.content);
  }, [note.id]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalTitle(e.target.value);
    onUpdate(note.id, { title: e.target.value, updatedAt: new Date().toISOString() });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalContent(e.target.value);
    onUpdate(note.id, { content: e.target.value, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-200">
      {/* Toolbar */}
      <div className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50">
        <div className="flex items-center text-xs text-slate-500 gap-4">
           <span>Last edited: {new Date(note.updatedAt).toLocaleString()}</span>
           {note.sentiment && (
             <span className={`px-2 py-0.5 rounded-full capitalize ${
               note.sentiment === 'positive' || note.sentiment === 'eureka' ? 'bg-emerald-500/10 text-emerald-400' :
               note.sentiment === 'frustrated' || note.sentiment === 'negative' ? 'bg-red-500/10 text-red-400' :
               'bg-slate-700 text-slate-400'
             }`}>
               Mood: {note.sentiment}
             </span>
           )}
        </div>
        <button
          onClick={onAnalyze}
          disabled={isAnalyzing || note.content.length < 10}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all ${
            isAnalyzing 
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
          }`}
        >
          {isAnalyzing ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Thinking...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
              AI Organize
            </>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-8 py-8">
        <input
          type="text"
          value={localTitle}
          onChange={handleTitleChange}
          placeholder="Note Title"
          className="w-full bg-transparent text-3xl font-bold text-white placeholder-slate-600 border-none outline-none mb-6"
        />
        
        <textarea
          value={localContent}
          onChange={handleContentChange}
          placeholder="Write your bugs, snippets, or ideas here..."
          className="w-full h-[calc(100%-4rem)] bg-transparent text-slate-300 font-mono text-sm leading-relaxed border-none outline-none resize-none p-0 focus:ring-0"
          spellCheck={false}
        />
      </div>

      {/* Tags Display */}
      {note.tags && note.tags.length > 0 && (
        <div className="h-12 border-t border-slate-800 bg-slate-900/30 flex items-center px-6 gap-2 overflow-x-auto">
          <span className="text-xs text-slate-500 mr-2">Detected Tags:</span>
          {note.tags.map(tag => (
            <span key={tag} className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded border border-indigo-500/30">
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};