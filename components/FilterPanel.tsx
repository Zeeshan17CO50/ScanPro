import React from 'react';
import { Sparkles, Layers, Ban, Image, Sun, FileText, Moon, Wand2, SunMoon, Loader2, Crop, Check } from 'lucide-react';
import { FilterType, FILTERS } from '../types';

interface FilterPanelProps {
  currentFilter: FilterType;
  onFilterSelect: (filter: FilterType) => void;
  onApplyAll: (filter: FilterType) => void;
  isProcessing?: boolean;
  isImageDoc?: boolean;
  autoCropEnabled?: boolean;
  onToggleAutoCrop?: () => void;
}

const IconMap: Record<string, React.ReactNode> = {
  Ban: <Ban size={18} />,
  Image: <Image size={18} />,
  Sparkles: <Sparkles size={18} />,
  Sun: <Sun size={18} />,
  FileText: <FileText size={18} />,
  Moon: <Moon size={18} />,
  SunMoon: <SunMoon size={18} />,
  Layers: <Layers size={18} />,
};

const FilterPanel: React.FC<FilterPanelProps> = ({ 
  currentFilter = 'none', 
  onFilterSelect, 
  onApplyAll, 
  isProcessing = false,
  isImageDoc = false,
  autoCropEnabled = false,
  onToggleAutoCrop
}) => {
  const categories = ['1. Print Ready', '2. Magic Scan', '3. Eco & Specialist', '4. Basic Tools'] as const;

  return (
    <div className="p-6 md:p-7 flex flex-col h-full bg-white animate-in slide-in-from-right duration-500 rounded-t-[2.5rem] md:rounded-none">
      <div className="flex items-center justify-between mb-8 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shadow-inner">
            <Wand2 className="text-emerald-600" size={18} />
          </div>
          <h3 className="font-black text-slate-800 tracking-tight text-lg uppercase italic">Enhance</h3>
        </div>
        {isProcessing && <Loader2 className="animate-spin text-emerald-600" size={18} />}
      </div>

      <div className="mb-8 p-5 rounded-3xl bg-slate-50 border border-slate-100 ring-4 ring-slate-50/50 group transition-all shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-sm
              ${autoCropEnabled ? 'bg-emerald-600 text-white' : 'bg-white text-slate-400'}`}>
              <Crop size={18} />
            </div>
            <div>
              <p className="text-xs font-black text-slate-800 uppercase tracking-tight">Smart Auto Crop</p>
              <p className="text-[10px] font-bold text-slate-400">CamScanner Engine</p>
            </div>
          </div>
          <button 
            onClick={onToggleAutoCrop}
            disabled={isProcessing}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none 
              ${autoCropEnabled ? 'bg-emerald-600' : 'bg-slate-300'} 
              ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xl ring-0 transition duration-300 ease-in-out
              ${autoCropEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8 pb-32 md:pb-0">
        {categories.map(cat => {
          const categoryFilters = FILTERS.filter(f => f.category === cat);
          if (categoryFilters.length === 0) return null;
          
          return (
            <div key={cat} className="space-y-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-2 flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                 {cat.split('. ')[1]}
              </h4>
              <div className="grid grid-cols-1 gap-2.5">
                {categoryFilters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => !isProcessing && onFilterSelect(filter.id)}
                    disabled={isProcessing}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left relative group
                      ${currentFilter === filter.id 
                        ? 'bg-slate-900 border-slate-900 text-white shadow-2xl shadow-slate-200' 
                        : 'bg-white border-slate-100 hover:border-emerald-100 hover:bg-slate-50 text-slate-700'}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300
                      ${currentFilter === filter.id 
                        ? 'bg-emerald-500 text-white scale-110 shadow-lg' 
                        : 'bg-slate-50 text-slate-400 group-hover:text-emerald-600 shadow-inner'}`}>
                      {IconMap[filter.iconName] || <Sparkles size={18} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[11px] font-black truncate leading-tight uppercase tracking-tight ${currentFilter === filter.id ? 'text-white' : 'text-slate-900'}`}>
                        {filter.label}
                      </p>
                      <p className={`text-[9px] truncate mt-1 font-bold ${currentFilter === filter.id ? 'text-slate-400' : 'text-slate-400'}`}>
                        {filter.description}
                      </p>
                    </div>
                    {currentFilter === filter.id && <Check className="text-emerald-400" size={14} />}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="fixed md:static bottom-0 left-0 right-0 p-6 bg-white border-t md:border-t-0 md:mt-8 md:pt-6 md:p-0 z-10 shrink-0">
        <button 
          onClick={() => !isProcessing && onApplyAll(currentFilter)}
          disabled={isProcessing}
          className={`w-full group py-4.5 rounded-2xl text-[11px] font-black text-white transition-all shadow-2xl flex items-center justify-center gap-3 active:scale-95 uppercase tracking-widest h-14
            ${isProcessing ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-200'}`}
        >
          {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Layers size={16} className="group-hover:rotate-12 transition-transform" />}
          {isProcessing ? 'Syncing...' : 'Apply to All Pages'}
        </button>
      </div>
    </div>
  );
};

export default FilterPanel;