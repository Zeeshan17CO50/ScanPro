
import React, { useEffect, useRef, useState } from 'react';
import { PageMetadata, FILTERS } from '../types';

interface ThumbnailListProps {
  docId: string;
  pdfProxy: any;
  pages: PageMetadata[];
  activeIndex: number;
  onPageSelect: (index: number) => void;
}

const ThumbnailList: React.FC<ThumbnailListProps> = ({ docId, pdfProxy, pages = [], activeIndex, onPageSelect }) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth custom-scrollbar bg-slate-50/50">
      {pages.map((page, idx) => (
        <ThumbnailItem 
          key={`${docId}-${idx}`}
          pdfProxy={pdfProxy}
          pageMeta={page}
          isActive={activeIndex === idx}
          onSelect={() => onPageSelect(idx)}
        />
      ))}
    </div>
  );
};

const ThumbnailItem: React.FC<{ pdfProxy: any; pageMeta: PageMetadata; isActive: boolean; onSelect: () => void }> = ({ pdfProxy, pageMeta, isActive, onSelect }) => {
  const [thumb, setThumb] = useState<string | null>(null);
  // Fix: changed type from HTMLDivElement to HTMLButtonElement to match the button ref below
  const containerRef = useRef<HTMLButtonElement>(null);
  const filterObj = FILTERS.find(f => f.id === pageMeta.filter);

  useEffect(() => {
    let isMounted = true;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !thumb && pdfProxy) {
        generateThumb();
      }
    }, { threshold: 0.1 });

    if (containerRef.current) observer.observe(containerRef.current);

    async function generateThumb() {
      try {
        const pdfPage = await pdfProxy.getPage(pageMeta.index + 1);
        const viewport = pdfPage.getViewport({ scale: 0.15 });
        const canvas = document.createElement('canvas');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await pdfPage.render({ canvasContext: ctx, viewport: viewport }).promise;
          if (isMounted) setThumb(canvas.toDataURL('image/jpeg', 0.5));
        }
        canvas.width = 0; canvas.height = 0;
      } catch (err) {
        console.error('Thumb err', err);
      }
    }

    return () => {
      isMounted = false;
      observer.disconnect();
    };
  }, [pdfProxy, pageMeta.index]);

  return (
    <button
      ref={containerRef}
      onClick={onSelect}
      className={`w-full text-left group transition-all rounded-2xl relative outline-none
        ${isActive ? 'scale-[1.02]' : 'hover:scale-[1.01]'}`}
    >
      <div className={`relative aspect-[1/1.414] rounded-xl overflow-hidden border-2 transition-all duration-300 shadow-sm bg-white
        ${isActive 
          ? 'border-emerald-500 ring-4 ring-emerald-50 shadow-emerald-100' 
          : 'border-white hover:border-emerald-200'}`}>
        
        {thumb ? (
          <img 
            src={thumb} 
            alt={`Page ${pageMeta.index + 1}`} 
            className="w-full h-full object-cover"
            style={{ filter: filterObj?.css }}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
             <div className="w-4 h-4 border-2 border-slate-200 border-t-emerald-500 rounded-full animate-spin"></div>
          </div>
        )}
        
        <div className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-md text-[9px] text-white px-1.5 py-0.5 rounded-full font-bold shadow-sm">
          {pageMeta.index + 1}
        </div>
      </div>
      
      <div className="mt-1.5 flex items-center justify-between px-1">
        <span className={`text-[9px] font-bold truncate transition-colors uppercase tracking-widest
          ${isActive ? 'text-emerald-700' : 'text-slate-400'}`}>
          {filterObj?.label || 'None'}
        </span>
      </div>
    </button>
  );
};

export default ThumbnailList;
