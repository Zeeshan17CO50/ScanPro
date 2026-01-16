
import React from 'react';
import { Download, Plus, ShieldCheck, Zap } from 'lucide-react';

interface HeaderProps {
  hasActiveDoc: boolean;
  onExport: () => void;
  onAddNew: () => void;
  isExporting: boolean;
  isLowSize: boolean;
  setIsLowSize: (v: boolean) => void;
}

const Header: React.FC<HeaderProps> = ({ hasActiveDoc, onExport, onAddNew, isExporting, isLowSize, setIsLowSize }) => {
  return (
    <header className="h-16 md:h-20 bg-white border-b px-4 md:px-8 flex items-center justify-between z-40 relative shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200 ring-4 ring-emerald-50">
          <ShieldCheck className="text-white" size={20} />
        </div>
        <div className="hidden sm:block">
          <h1 className="text-base font-black text-slate-800 leading-tight tracking-tight">SCANPRO</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Studio Pro v2.5</p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {hasActiveDoc && (
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200 group relative">
            <Zap size={14} className={isLowSize ? "text-amber-500 animate-pulse" : "text-slate-300"} />
            <span className="text-[10px] font-black text-slate-500 uppercase hidden md:inline">Turbo Eco (Fast)</span>
            <button 
              onClick={() => setIsLowSize(!isLowSize)}
              className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none 
                ${isLowSize ? 'bg-amber-500' : 'bg-slate-300'}`}
            >
              <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                ${isLowSize ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
            <div className="absolute top-full mt-2 right-0 w-52 p-2 bg-slate-900 text-white text-[9px] rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-xl font-medium">
              Enable "Turbo Eco" for near-instant 5x faster downloads. Best for mobile sharing and printing.
            </div>
          </div>
        )}

        <button 
          onClick={onAddNew}
          className="flex items-center gap-2 px-3 md:px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all active:scale-95"
        >
          <Plus size={16} />
          <span className="hidden md:inline">New Upload</span>
        </button>
        
        {hasActiveDoc && (
          <button 
            onClick={onExport}
            disabled={isExporting}
            className={`hidden md:flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-xl transition-all active:scale-95
              ${isExporting 
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-emerald-200'}`}
          >
            {isExporting ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-3 w-3 border-2 border-slate-300 border-t-white"></div>
                Rendering...
              </div>
            ) : (
              <>
                <Download size={16} />
                Download PDF
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
