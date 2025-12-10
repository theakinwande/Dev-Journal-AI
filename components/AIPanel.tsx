import React, { useState, useRef, useEffect } from 'react';
import { Note, ChatMessage } from '../types';
import { streamChatWithJournal } from '../services/geminiService';

interface AIPanelProps {
  activeNote: Note | null;
  allNotes: Note[];
  onSelectNote: (id: string) => void;
}

export const AIPanel: React.FC<AIPanelProps> = ({ activeNote, allNotes, onSelectNote }) => {
  const [activeTab, setActiveTab] = useState<'insights' | 'chat'>('insights');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const relatedNotes = activeNote?.relatedNoteIds
    ? allNotes.filter(n => activeNote.relatedNoteIds?.includes(n.id))
    : [];

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: Date.now() };
    setChatHistory(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Create a placeholder message for the AI response
      const modelMsgId = Date.now();
      setChatHistory(prev => [...prev, { role: 'model', text: '', timestamp: modelMsgId }]);

      const stream = streamChatWithJournal(
        userMsg.text, 
        allNotes, 
        chatHistory
      );
      
      let fullResponse = "";
      
      for await (const chunk of stream) {
        fullResponse += chunk;
        setChatHistory(prev => {
          const newHistory = [...prev];
          // Update the last message (the placeholder)
          const lastIndex = newHistory.length - 1;
          if (newHistory[lastIndex].role === 'model') {
             newHistory[lastIndex] = { ...newHistory[lastIndex], text: fullResponse };
          }
          return newHistory;
        });
      }

    } catch (err) {
      console.error(err);
      setChatHistory(prev => {
        // Remove the empty placeholder if it failed completely or append error
        return [...prev.slice(0, -1), { role: 'model', text: "Sorry, I had trouble accessing your journal brain.", timestamp: Date.now() }];
      });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="w-80 h-full bg-slate-900 border-l border-slate-800 flex flex-col flex-shrink-0">
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('insights')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'insights' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'}`}
        >
          Insights
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'chat' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'}`}
        >
          Chat Journal
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'insights' ? (
          <div className="space-y-6">
            {!activeNote ? (
              <div className="text-center text-slate-500 mt-10">Select a note to see insights</div>
            ) : (
              <>
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Summary</h3>
                  <div className="bg-slate-800/50 p-3 rounded-md border border-slate-800">
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {activeNote.summary || "Click 'AI Organize' to generate a summary."}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Linked Notes</h3>
                  {relatedNotes.length > 0 ? (
                    <div className="space-y-2">
                      {relatedNotes.map(note => (
                        <button
                          key={note.id}
                          onClick={() => onSelectNote(note.id)}
                          className="w-full text-left p-2.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors group"
                        >
                          <div className="text-sm font-medium text-indigo-300 group-hover:text-indigo-200 truncate">
                            {note.title}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-1">
                            {note.summary || "No summary"}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">No related notes found yet.</p>
                  )}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="flex-1 space-y-4 mb-4">
              {chatHistory.length === 0 && (
                <div className="text-center text-slate-600 text-sm mt-10">
                  Ask questions about your notes, e.g.,<br/> "What did I learn about React hooks?"
                </div>
              )}
              {chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-lg p-3 text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-200'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && chatHistory.length > 0 && chatHistory[chatHistory.length - 1].text === '' && (
                 <div className="flex justify-start">
                  <div className="bg-slate-800 rounded-lg p-3 text-sm text-slate-400">
                    <span className="animate-pulse">Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>
        )}
      </div>

      {activeTab === 'chat' && (
        <div className="p-3 border-t border-slate-800 bg-slate-900">
          <div className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask your journal..."
              className="w-full bg-slate-950 text-slate-200 text-sm rounded-md pl-3 pr-10 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 border border-slate-800"
            />
            <button 
              onClick={handleSendMessage}
              disabled={isTyping}
              className="absolute right-2 top-1.5 p-1 text-indigo-500 hover:text-indigo-400 disabled:opacity-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};