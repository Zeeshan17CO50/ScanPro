
import React from 'react';
import { FileText, Trash2, CheckCircle2, AlertCircle, X, Box } from 'lucide-react';
import { DocumentState } from '../types';

interface DocumentSidebarProps {
  documents: DocumentState[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onClose?: () => void;
}

const DocumentSidebar: React.FC<DocumentSidebarProps> = ({ documents, activeId, onSelect, onDelete, onClose }) => {
  return (
    <aside className="w-full h-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col z-30 transition-all shadow-2xl">
      <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Box className="text-emerald-500" size={18} />
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Workspace</h2>
        </div>
        {onClose && (
          <button onClick={onClose} className="md:hidden p-2 text-slate-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {documents.length === 0 && (
          <div className="text-center py-10">
            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">No Active Jobs</p>
          </div>
        )}
        {documents.map((doc) => {
          const isActive = activeId === doc.id;
          return (
            <div key={doc.id} className="relative group animate-in slide-in-from-left duration-300">
              <button
                onClick={() => onSelect(doc.id)}
                className={`w-full text-left rounded-2xl p-4 flex items-start gap-4 transition-all relative overflow-hidden border
                  ${isActive 
                    ? 'bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-900/40' 
                    : 'bg-slate-800/50 border-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
              >
                <div className={`mt-0.5 p-2 rounded-xl shrink-0 transition-colors
                  ${isActive ? 'bg-white/20' : 'bg-slate-900 shadow-inner'}`}>
                  {doc.status === 'ready' ? <CheckCircle2 size={16} /> : 
                   doc.status === 'loading' ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> :
                   doc.status === 'error' ? <AlertCircle size={16} className="text-red-400" /> :
                   <FileText size={16} />}
                </div>
                
                <div className="flex-1 min-w-0 pr-10">
                  <p className="text-xs font-black truncate leading-tight tracking-tight uppercase">{doc.name}</p>
                  <p className={`text-[10px] font-bold mt-1 uppercase tracking-wider ${isActive ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {doc.pages.length || '?'} Pages • {doc.type}
                  </p>
                </div>
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  // Direct call for immediate workspace cleanup
                  onDelete(doc.id);
                }}
                className={`absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-xl transition-all z-20
                  ${isActive 
                    ? 'text-white/80 hover:bg-white/10 hover:text-white opacity-100' 
                    : 'text-slate-500 hover:bg-red-500/10 hover:text-red-400 opacity-0 group-hover:opacity-100'}`}
                title="Remove job"
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>
      
      <div className="p-4 bg-slate-900/80 border-t border-slate-800">
        <div className="flex items-center gap-3 px-3 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">System Operational</span>
        </div>
      </div>
    </aside>
  );
};

export default DocumentSidebar;
