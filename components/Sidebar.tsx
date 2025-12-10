import React, { useMemo, useState } from 'react';
import { Note } from '../types';

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onDeleteNote: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  notes, 
  activeNoteId, 
  onSelectNote, 
  onCreateNote,
  onDeleteNote
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredNotes = useMemo(() => {
    return notes.filter(n => 
      n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      n.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
    ).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [notes, searchTerm]);

  return (
    <div className="w-80 h-full bg-slate-900 border-r border-slate-800 flex flex-col flex-shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <span className="text-indigo-500">⚡</span> DevBrain
          </h1>
          <button 
            onClick={onCreateNote}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md transition-colors"
            aria-label="New Note"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
        </div>
        <div className="relative">
          <input 
            type="text" 
            placeholder="Search notes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 text-slate-200 text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Note List */}
      <div className="flex-1 overflow-y-auto">
        {filteredNotes.length === 0 ? (
          <div className="p-6 text-center text-slate-500 text-sm">
            No notes found.
          </div>
        ) : (
          <ul>
            {filteredNotes.map(note => (
              <li key={note.id}>
                <button
                  onClick={() => onSelectNote(note.id)}
                  className={`w-full text-left p-4 border-b border-slate-800 hover:bg-slate-800/50 transition-colors group relative ${activeNoteId === note.id ? 'bg-slate-800 border-l-4 border-l-indigo-500' : 'border-l-4 border-l-transparent'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h3 className={`font-medium truncate pr-6 ${activeNoteId === note.id ? 'text-white' : 'text-slate-300'}`}>
                      {note.title || 'Untitled Note'}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 truncate mb-2">
                    {note.summary || note.content.substring(0, 50) || 'No content...'}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 overflow-hidden">
                      {note.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 2 && (
                        <span className="text-[10px] text-slate-500">+{note.tags.length - 2}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-600">
                      {new Date(note.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  {/* Delete Button (visible on hover) */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); onDeleteNote(note.id); }}
                    className="absolute top-4 right-2 p-1 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                     <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};