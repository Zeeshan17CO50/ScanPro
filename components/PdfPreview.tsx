
import React, { useMemo, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, FileText } from 'lucide-react';
import { PageMetadata, FILTERS } from '../types';

interface PdfPreviewProps {
  pdfProxy: any;
  pageMetadata: PageMetadata | null;
  onPrev: () => void;
  onNext: () => void;
  isFirst: boolean;
  isLast: boolean;
}

const PdfPreview: React.FC<PdfPreviewProps> = ({ pdfProxy, pageMetadata, onPrev, onNext, isFirst, isLast }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(false);
  const renderTaskRef = useRef<any>(null);

  const currentFilter = useMemo(() => 
    pageMetadata ? FILTERS.find(f => f.id === pageMetadata.filter) : FILTERS[0], 
    [pageMetadata?.filter]
  );

  useEffect(() => {
    let active = true;
    async function renderPage() {
      if (!pdfProxy || !pageMetadata || !canvasRef.current) return;
      
      setLoading(true);
      
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (e) {}
      }

      try {
        const page = await pdfProxy.getPage(pageMetadata.index + 1);
        if (!active) return;

        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        
        if (context) {
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          const renderContext = {
            canvasContext: context,
            viewport: viewport,
          };
          
          const task = page.render(renderContext);
          renderTaskRef.current = task;
          await task.promise;
        }
      } catch (err) {
        if (err.name !== 'RenderingCancelledException' && active) {
          console.error('Render error:', err);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    renderPage();
    return () => { active = false; };
  }, [pdfProxy, pageMetadata?.index]);

  if (!pageMetadata) return null;

  return (
    <div className="flex-1 flex flex-col p-6 md:p-10 overflow-hidden select-none relative animate-in fade-in duration-700">
      <div className="absolute inset-y-0 left-0 right-0 flex justify-between items-center px-4 md:px-8 pointer-events-none z-20">
        <button 
          onClick={onPrev}
          disabled={isFirst}
          className={`w-14 h-14 rounded-full flex items-center justify-center bg-white shadow-2xl pointer-events-auto transition-all transform active:scale-90 border border-slate-100
            ${isFirst ? 'opacity-0 -translate-x-10 pointer-events-none' : 'hover:bg-emerald-50 text-slate-800 hover:text-emerald-600'}`}
        >
          <ChevronLeft size={28} strokeWidth={2.5} />
        </button>
        <button 
          onClick={onNext}
          disabled={isLast}
          className={`w-14 h-14 rounded-full flex items-center justify-center bg-white shadow-2xl pointer-events-auto transition-all transform active:scale-90 border border-slate-100
            ${isLast ? 'opacity-0 translate-x-10 pointer-events-none' : 'hover:bg-emerald-50 text-slate-800 hover:text-emerald-600'}`}
        >
          <ChevronRight size={28} strokeWidth={2.5} />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center overflow-hidden">
        <div className="relative group max-h-full">
          <div className="bg-white p-3 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.15)] rounded-lg ring-1 ring-slate-200/60 overflow-hidden animate-in zoom-in-95 duration-500">
            <canvas 
              ref={canvasRef}
              key={`canvas-${pageMetadata.index}`}
              className={`max-w-full max-h-[calc(100vh-260px)] w-auto h-auto transition-all duration-500 ease-out ${loading ? 'opacity-50 blur-md scale-[0.98]' : 'opacity-100 scale-100'}`}
              style={{ filter: currentFilter?.css }}
            />
          </div>
          
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[2px] rounded-lg">
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Enhancing...</span>
              </div>
            </div>
          )}

          <div className="absolute bottom-6 right-6 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md text-white px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
            <ZoomIn size={14} className="text-emerald-400" />
            Studio Rendering: Page {pageMetadata.index + 1}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-center shrink-0">
        <div className="flex items-center gap-6 bg-white px-7 py-3.5 rounded-[2rem] shadow-2xl shadow-slate-200/50 border border-slate-100 ring-8 ring-slate-50/50">
          <div className="flex flex-col items-center leading-none">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter mb-1.5">Page</span>
            <span className="text-xl font-black text-slate-900">{pageMetadata.index + 1}</span>
          </div>
          <div className="w-px h-8 bg-slate-100"></div>
          <div className="flex flex-col items-start leading-none min-w-[120px]">
            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tighter mb-1.5">Active Filter</span>
            <span className="text-sm font-bold text-slate-700">{currentFilter?.label || 'None'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PdfPreview;
