
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Layout, AlertCircle, Loader2, CheckCircle, Menu, Layers, Download, X } from 'lucide-react';
import { AppState, DocumentState, PageMetadata, FilterType, FILTERS } from './types';
import PdfUploader from './components/PdfUploader';
import PdfPreview from './components/PdfPreview';
import FilterPanel from './components/FilterPanel';
import ThumbnailList from './components/ThumbnailList';
import Header from './components/Header';
import DocumentSidebar from './components/DocumentSidebar';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

declare const pdfjsLib: any;

interface BatchProgress {
  current: number;
  total: number;
  active: boolean;
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    documents: {},
    activeDocId: null,
    isAddingNew: false,
  });

  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchProgress | null>(null);
  const [isLowSize, setIsLowSize] = useState(false);
  const [mobileMenu, setMobileMenu] = useState<'none' | 'filters' | 'pages' | 'sidebar'>('none');
  
  const pdfCache = useRef<Map<string, any>>(new Map());
  const docIdsRef = useRef<Set<string>>(new Set());
  const latestDocsRef = useRef<Record<string, DocumentState>>({});
  const processingRef = useRef<Set<string>>(new Set());

  // Keep refs in sync with state for safe access in async hydration loops
  useEffect(() => {
    latestDocsRef.current = state.documents;
    docIdsRef.current = new Set(Object.keys(state.documents));
  }, [state.documents]);

  useEffect(() => {
    if (typeof pdfjsLib !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return () => {
      pdfCache.current.forEach(proxy => proxy.destroy?.());
      pdfCache.current.clear();
    };
  }, []);

  const smartCropImage = useCallback((img: HTMLImageElement | HTMLCanvasElement): { source: HTMLImageElement | HTMLCanvasElement; width: number; height: number } => {
    const analysisWidth = 400; 
    const analysisHeight = (img.height / img.width) * analysisWidth;
    const canvas = document.createElement('canvas');
    canvas.width = analysisWidth;
    canvas.height = analysisHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    if (!ctx) return { source: img, width: img.width, height: img.height };
    
    ctx.drawImage(img, 0, 0, analysisWidth, analysisHeight);
    const imageData = ctx.getImageData(0, 0, analysisWidth, analysisHeight);
    const data = imageData.data;

    const getB = (x: number, y: number) => {
      const idx = (Math.floor(y) * analysisWidth + Math.floor(x)) * 4;
      return (data[idx] + data[idx+1] + data[idx+2]) / 3;
    };

    const bgAvg = (getB(0,0) + getB(analysisWidth-1, 0) + getB(0, analysisHeight-1) + getB(analysisWidth-1, analysisHeight-1)) / 4;
    const threshold = 35; 
    let left = 0, right = analysisWidth - 1, top = 0, bottom = analysisHeight - 1;
    const consensusRequirement = 0.25;

    for (let y = 0; y < analysisHeight * 0.45; y++) {
      let count = 0;
      for (let x = 0; x < analysisWidth; x += 5) {
        if (Math.abs(getB(x, y) - bgAvg) > threshold) count++;
      }
      if (count > (analysisWidth / 5) * consensusRequirement) { top = y; break; }
    }

    for (let y = analysisHeight - 1; y > analysisHeight * 0.55; y--) {
      let count = 0;
      for (let x = 0; x < analysisWidth; x += 5) {
        if (Math.abs(getB(x, y) - bgAvg) > threshold) count++;
      }
      if (count > (analysisWidth / 5) * consensusRequirement) { bottom = y; break; }
    }

    for (let x = 0; x < analysisWidth * 0.45; x++) {
      let count = 0;
      for (let y = 0; y < analysisHeight; y += 5) {
        if (Math.abs(getB(x, y) - bgAvg) > threshold) count++;
      }
      if (count > (analysisHeight / 5) * consensusRequirement) { left = x; break; }
    }

    for (let x = analysisWidth - 1; x > analysisWidth * 0.55; x--) {
      let count = 0;
      for (let y = 0; y < analysisHeight; y += 5) {
        if (Math.abs(getB(x, y) - bgAvg) > threshold) count++;
      }
      if (count > (analysisHeight / 5) * consensusRequirement) { right = x; break; }
    }

    if (right - left < 60 || bottom - top < 60) {
      return { source: img, width: img.width, height: img.height };
    }

    const padW = (right - left) * 0.012;
    const padH = (bottom - top) * 0.012;
    left = Math.max(0, left - padW);
    top = Math.max(0, top - padH);
    right = Math.min(analysisWidth - 1, right + padW);
    bottom = Math.min(analysisHeight - 1, bottom + padH);

    const scale = img.width / analysisWidth;
    const finalX = left * scale;
    const finalY = top * scale;
    const finalW = (right - left) * scale;
    const finalH = (bottom - top) * scale;

    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = finalW;
    resultCanvas.height = finalH;
    const resultCtx = resultCanvas.getContext('2d');
    resultCtx?.drawImage(img, finalX, finalY, finalW, finalH, 0, 0, finalW, finalH);

    return { source: resultCanvas, width: finalW, height: finalH };
  }, []);

  const createVirtualPdfProxy = useCallback(async (images: File[], autoCrop: boolean) => {
    const pages = await Promise.all(images.map(async (file) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((resolve) => {
        img.onload = resolve;
        img.src = url;
      });
      const processed = autoCrop ? smartCropImage(img) : { source: img, width: img.width, height: img.height };
      return { ...processed, originalUrl: url };
    }));

    return {
      numPages: pages.length,
      getPage: async (index: number) => {
        const { source, width, height } = pages[index - 1];
        return {
          getViewport: ({ scale }: { scale: number }) => ({ width: width * scale, height: height * scale }),
          render: (renderContext: any) => {
            const { canvasContext, viewport } = renderContext;
            canvasContext.drawImage(source, 0, 0, viewport.width, viewport.height);
            return { promise: Promise.resolve() };
          },
          cleanup: () => {}
        };
      },
      destroy: () => { pages.forEach(p => URL.revokeObjectURL(p.originalUrl)); }
    };
  }, [smartCropImage]);

  const hydrateDocument = useCallback(async (docId: string) => {
    if (pdfCache.current.has(docId) || processingRef.current.has(docId)) return;
    
    const currentDocState = latestDocsRef.current[docId];
    if (!currentDocState || currentDocState.status === 'ready' || currentDocState.status === 'error') return;

    processingRef.current.add(docId);
    
    setState(prev => {
      if (!prev.documents[docId]) return prev;
      return {
        ...prev,
        documents: { ...prev.documents, [docId]: { ...prev.documents[docId], status: 'loading' } }
      };
    });

    try {
      let virtualProxy;
      let numPages = 0;
      const pagesMetadata: PageMetadata[] = [];
      const autoCrop = currentDocState.autoCropEnabled ?? false;

      if (currentDocState.type === 'pdf' && currentDocState.file) {
        const arrayBuffer = await currentDocState.file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        numPages = pdf.numPages;

        for (let i = 1; i <= numPages; i++) {
          if (!docIdsRef.current.has(docId)) break;
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.0 });
          let dims = { width: viewport.width, height: viewport.height };
          
          if (autoCrop) {
            const detectViewport = page.getViewport({ scale: 0.4 });
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = detectViewport.width;
            tempCanvas.height = detectViewport.height;
            const tempCtx = tempCanvas.getContext('2d');
            if (tempCtx) {
              await page.render({ canvasContext: tempCtx, viewport: detectViewport }).promise;
              const { width, height } = smartCropImage(tempCanvas);
              dims = { width: width / 0.4, height: height / 0.4 };
            }
          }

          pagesMetadata.push({ index: i - 1, filter: 'none', dimensions: dims });
          page.cleanup?.();
          if (i % 30 === 0) await new Promise(r => setTimeout(r, 0));
        }
        virtualProxy = pdf;
      } else if (currentDocState.type === 'images' && currentDocState.imageFiles) {
        virtualProxy = await createVirtualPdfProxy(currentDocState.imageFiles, autoCrop);
        numPages = virtualProxy.numPages;
        for (let i = 1; i <= numPages; i++) {
          const page = await virtualProxy.getPage(i);
          const viewport = page.getViewport({ scale: 1.0 });
          pagesMetadata.push({ index: i - 1, filter: 'none', dimensions: { width: viewport.width, height: viewport.height } });
        }
      }

      if (docIdsRef.current.has(docId)) {
        pdfCache.current.set(docId, virtualProxy);
        setState(prev => {
          if (!prev.documents[docId]) {
            virtualProxy?.destroy?.();
            return prev;
          }
          return {
            ...prev,
            documents: {
              ...prev.documents,
              [docId]: { ...prev.documents[docId], pages: pagesMetadata, numPages: numPages, status: 'ready' }
            }
          };
        });
      } else {
        virtualProxy?.destroy?.();
      }
    } catch (error) {
      console.error('Hydration failed:', error);
      setState(prev => {
        if (!prev.documents[docId]) return prev;
        return {
          ...prev,
          documents: { ...prev.documents, [docId]: { ...prev.documents[docId], status: 'error' } }
        };
      });
    } finally {
      processingRef.current.delete(docId);
    }
  }, [createVirtualPdfProxy, smartCropImage]);

  const handleFileUpload = async (files: File[]) => {
    const pdfFiles = files.filter(f => f.type === 'application/pdf');
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    const zipFiles = files.filter(f => f.name.toLowerCase().endsWith('.zip'));

    const newDocs: Record<string, DocumentState> = {};
    let firstId = '';

    pdfFiles.forEach((file) => {
      const id = crypto.randomUUID();
      if (!firstId) firstId = id;
      newDocs[id] = { id, name: file.name, type: 'pdf', file, pages: [], numPages: 0, activePageIndex: 0, status: 'idle', autoCropEnabled: false };
    });

    if (imageFiles.length > 0) {
      const id = crypto.randomUUID();
      if (!firstId) firstId = id;
      newDocs[id] = { id, name: `Image Batch ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, type: 'images', imageFiles: imageFiles, pages: [], numPages: 0, activePageIndex: 0, status: 'idle', autoCropEnabled: true };
    }

    for (const zipFile of zipFiles) {
      try {
        const zip = await JSZip.loadAsync(zipFile);
        const extractedImages: File[] = [];
        const imageEntries = (Object.values(zip.files) as any[]).filter(entry => !entry.dir && /\.(jpe?g|png|webp|bmp|gif)$/i.test(entry.name));
        for (const entry of imageEntries) {
          const blob = await entry.async('blob');
          extractedImages.push(new File([blob], entry.name, { type: `image/${entry.name.split('.').pop()}` }));
        }
        if (extractedImages.length > 0) {
          const id = crypto.randomUUID();
          if (!firstId) firstId = id;
          newDocs[id] = { id, name: zipFile.name.replace('.zip', ''), type: 'images', imageFiles: extractedImages, pages: [], numPages: 0, activePageIndex: 0, status: 'idle', autoCropEnabled: true };
        }
      } catch (err) { console.error(err); }
    }

    setState(prev => ({ 
      ...prev, 
      documents: { ...prev.documents, ...newDocs }, 
      activeDocId: prev.activeDocId || firstId, 
      isAddingNew: false 
    }));
  };

  useEffect(() => {
    if (state.activeDocId) hydrateDocument(state.activeDocId);
  }, [state.activeDocId, hydrateDocument]);

  const activeDoc = state.activeDocId ? state.documents[state.activeDocId] : null;

  const deleteDocument = useCallback((id: string) => {
    processingRef.current.delete(id);
    const proxy = pdfCache.current.get(id);
    if (proxy) {
      try { proxy.destroy?.(); } catch (e) { console.warn('Destroy failed:', e); }
      pdfCache.current.delete(id);
    }

    const currentDocs = { ...latestDocsRef.current };
    delete currentDocs[id];
    const remainingIds = Object.keys(currentDocs);
    
    latestDocsRef.current = currentDocs;
    docIdsRef.current = new Set(remainingIds);

    setState(prev => {
      const updatedDocs = { ...prev.documents };
      delete updatedDocs[id];
      let nextActiveId = prev.activeDocId;
      if (prev.activeDocId === id) nextActiveId = remainingIds.length > 0 ? remainingIds[0] : null;
      return { ...prev, documents: updatedDocs, activeDocId: nextActiveId, isAddingNew: remainingIds.length === 0 };
    });
  }, []);

  const toggleAutoCrop = () => {
    if (!state.activeDocId || !activeDoc) return;
    const currentProxy = pdfCache.current.get(state.activeDocId);
    if (currentProxy) {
      currentProxy.destroy?.();
      pdfCache.current.delete(state.activeDocId);
    }

    setState(prev => {
      const doc = prev.documents[prev.activeDocId!];
      return { 
        ...prev, 
        documents: { 
          ...prev.documents, 
          [prev.activeDocId!]: { ...doc, autoCropEnabled: !doc.autoCropEnabled, status: 'idle', pages: [] } 
        } 
      };
    });
  };

  const applyFilterToPage = (filter: FilterType) => {
    if (!state.activeDocId) return;
    setState(prev => {
      const doc = prev.documents[prev.activeDocId!];
      if (!doc || !doc.pages[doc.activePageIndex]) return prev;
      const newPages = [...doc.pages];
      newPages[doc.activePageIndex] = { ...newPages[doc.activePageIndex], filter };
      return { ...prev, documents: { ...prev.documents, [prev.activeDocId!]: { ...doc, pages: newPages } } };
    });
  };

  const applyFilterToAll = async (filter: FilterType) => {
    if (!state.activeDocId || !activeDoc) return;
    setBatchProgress({ current: 0, total: activeDoc.pages.length, active: true });
    let updatedPages = activeDoc.pages.map(p => ({ ...p, filter }));
    for (let i = 0; i <= updatedPages.length; i += 10) {
      setBatchProgress(prev => prev ? { ...prev, current: Math.min(i, updatedPages.length) } : null);
      await new Promise(r => requestAnimationFrame(r));
    }
    setState(prev => ({ 
      ...prev, 
      documents: { ...prev.documents, [prev.activeDocId!]: { ...prev.documents[prev.activeDocId!], pages: updatedPages } } 
    }));
    setTimeout(() => { setBatchProgress(null); setMobileMenu('none'); }, 500);
  };

  const handleExport = async () => {
    if (!activeDoc || activeDoc.status !== 'ready') return;
    const proxy = pdfCache.current.get(activeDoc.id);
    if (!proxy) return;
    setExportProgress(1);
    
    const firstPage = activeDoc.pages[0];
    const doc = new jsPDF({ 
      orientation: firstPage.dimensions.width > firstPage.dimensions.height ? 'l' : 'p', 
      unit: 'pt', 
      format: [firstPage.dimensions.width, firstPage.dimensions.height], 
      compress: true 
    });

    const exportCanvas = document.createElement('canvas');
    const filterCanvas = document.createElement('canvas');
    
    // Turbo Eco Mode: ~70% fewer pixels to process and higher compression quality
    const scaleFactor = isLowSize ? 0.4 : 1.5;
    const jpegQuality = isLowSize ? 0.25 : 0.75;
    const compression = isLowSize ? 'FAST' : 'SLOW';

    for (let i = 0; i < activeDoc.pages.length; i++) {
      const pageMeta = activeDoc.pages[i];
      const page = await proxy.getPage(i + 1);
      const renderViewport = page.getViewport({ scale: scaleFactor }); 
      
      exportCanvas.width = renderViewport.width;
      exportCanvas.height = renderViewport.height;
      // desynchronized context for lower latency on fast exports
      const ctx = exportCanvas.getContext('2d', { alpha: false, desynchronized: isLowSize });
      
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
        const filterObj = FILTERS.find(f => f.id === pageMeta.filter);
        const hasFilter = filterObj && filterObj.css !== 'none';
        
        let finalSource = exportCanvas;

        // Skip redundant filter blit if no filter is active
        if (hasFilter) {
          filterCanvas.width = renderViewport.width;
          filterCanvas.height = renderViewport.height;
          const filterCtx = filterCanvas.getContext('2d', { alpha: false });
          if (filterCtx) {
            filterCtx.filter = filterObj!.css;
            filterCtx.drawImage(exportCanvas, 0, 0);
            finalSource = filterCanvas;
          }
        }
        
        if (i > 0) doc.addPage([pageMeta.dimensions.width, pageMeta.dimensions.height], pageMeta.dimensions.width > pageMeta.dimensions.height ? 'l' : 'p');
        
        // Performance: passing a compressed dataURL is often faster for jsPDF than raw canvas input
        doc.addImage(finalSource.toDataURL('image/jpeg', jpegQuality), 'JPEG', 0, 0, pageMeta.dimensions.width, pageMeta.dimensions.height, undefined, compression);
      }
      
      page.cleanup();
      setExportProgress(Math.round(((i + 1) / activeDoc.pages.length) * 100));
      
      // Fast mode yield: less frequent yielding for higher throughput
      const yieldFrequency = isLowSize ? 20 : 5;
      if (i % yieldFrequency === 0) await new Promise(r => setTimeout(r, 0));
    }
    
    doc.save(`ScanPro_${activeDoc.name.replace(/(\.pdf|\.zip)$/i, '')}_${isLowSize ? 'Eco' : 'HD'}.pdf`);
    setExportProgress(null);
  };

  const docList = Object.values(state.documents);
  const showUploader = docList.length === 0 || state.isAddingNew;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100 font-inter">
      <Header 
        hasActiveDoc={!!activeDoc && activeDoc.status === 'ready'} 
        onExport={handleExport} 
        isExporting={exportProgress !== null}
        onAddNew={() => setState(prev => ({ ...prev, isAddingNew: true }))}
        isLowSize={isLowSize}
        setIsLowSize={setIsLowSize}
      />

      <main className="flex-1 flex overflow-hidden relative">
        {docList.length > 0 && (
          <div className={`${mobileMenu === 'sidebar' ? 'flex fixed inset-0 z-50' : 'hidden md:flex'}`}>
            <DocumentSidebar 
              documents={docList} 
              activeId={state.activeDocId} 
              onSelect={(id) => { setState(prev => ({ ...prev, activeDocId: id, isAddingNew: false })); setMobileMenu('none'); }}
              onDelete={deleteDocument}
              onClose={() => setMobileMenu('none')}
            />
            {mobileMenu === 'sidebar' && <div className="absolute inset-0 bg-black/40 md:hidden -z-10" onClick={() => setMobileMenu('none')} />}
          </div>
        )}

        <div className="flex-1 flex overflow-hidden relative">
          {showUploader ? (
            <div className="flex-1 flex items-center justify-center p-4 md:p-6 bg-slate-100 overflow-y-auto">
              <PdfUploader 
                onFilesSelected={handleFileUpload} 
                onCancel={docList.length > 0 ? () => setState(prev => ({ ...prev, isAddingNew: false })) : undefined}
              />
            </div>
          ) : activeDoc ? (
            <>
              <aside className="hidden md:flex w-64 border-r bg-white flex-col shadow-xl z-10 overflow-hidden">
                <div className="p-4 border-b bg-slate-50 flex items-center justify-between shrink-0">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Layout size={12} className="text-emerald-600" /> Page Index
                  </h3>
                  <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">{activeDoc.numPages}</span>
                </div>
                {activeDoc.status === 'ready' ? (
                  <ThumbnailList docId={activeDoc.id} pdfProxy={pdfCache.current.get(activeDoc.id)} pages={activeDoc.pages} activeIndex={activeDoc.activePageIndex} onPageSelect={(idx) => setState(prev => {
                    const d = prev.documents[prev.activeDocId!];
                    return d ? { ...prev, documents: { ...prev.documents, [prev.activeDocId!]: { ...d, activePageIndex: idx } } } : prev;
                  })} />
                ) : <div className="flex-1 flex items-center justify-center"><div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>}
              </aside>

              <div className="flex-1 flex flex-col bg-slate-200/50 relative overflow-hidden">
                {activeDoc.status === 'ready' && activeDoc.pages[activeDoc.activePageIndex] ? (
                  <PdfPreview 
                    pdfProxy={pdfCache.current.get(activeDoc.id)}
                    pageMetadata={activeDoc.pages[activeDoc.activePageIndex]} 
                    onPrev={() => setState(prev => { const d = prev.documents[prev.activeDocId!]; return d ? { ...prev, documents: { ...prev.documents, [prev.activeDocId!]: { ...d, activePageIndex: Math.max(0, d.activePageIndex - 1) } } } : prev; })}
                    onNext={() => setState(prev => { const d = prev.documents[prev.activeDocId!]; return d ? { ...prev, documents: { ...prev.documents, [prev.activeDocId!]: { ...d, activePageIndex: Math.min(d.pages.length - 1, d.activePageIndex + 1) } } } : prev; })}
                    isFirst={activeDoc.activePageIndex === 0}
                    isLast={activeDoc.activePageIndex === activeDoc.pages.length - 1}
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center gap-4">
                    <Loader2 className="w-12 h-12 text-emerald-600 animate-spin" />
                    <p className="text-sm font-bold text-slate-600 uppercase tracking-widest">Processing Changes...</p>
                    <p className="text-[10px] text-slate-400 max-w-xs text-center">Applying studio quality preprocessing and updating workspace assets.</p>
                  </div>
                )}
                
                <div className="md:hidden sticky bottom-0 left-0 right-0 bg-white border-t p-3 flex items-center justify-around z-40 shadow-2xl">
                   <button onClick={() => setMobileMenu('sidebar')} className="flex flex-col items-center gap-1 text-slate-500">
                     <Menu size={20} /> <span className="text-[10px] font-bold">Workspace</span>
                   </button>
                   <button onClick={() => setMobileMenu('pages')} className="flex flex-col items-center gap-1 text-slate-500">
                     <Layout size={20} /> <span className="text-[10px] font-bold">Pages</span>
                   </button>
                   <button onClick={() => setMobileMenu('filters')} className="flex flex-col items-center gap-1 text-emerald-600">
                     <Layers size={20} /> <span className="text-[10px] font-bold">Filters</span>
                   </button>
                   <button onClick={handleExport} disabled={exportProgress !== null} className="flex flex-col items-center gap-1 text-emerald-600">
                     <Download size={20} /> <span className="text-[10px] font-bold">Download</span>
                   </button>
                </div>
              </div>

              <div className={`${mobileMenu === 'filters' ? 'fixed inset-x-0 bottom-0 z-50 h-[70vh] rounded-t-[2.5rem] shadow-2xl' : 'hidden md:flex w-72 h-full border-l'}`}>
                <div className="md:hidden absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-slate-200 rounded-full" />
                <FilterPanel 
                  isImageDoc={activeDoc.type === 'images'}
                  autoCropEnabled={activeDoc.autoCropEnabled ?? false}
                  onToggleAutoCrop={toggleAutoCrop}
                  currentFilter={activeDoc.pages[activeDoc.activePageIndex]?.filter || 'none'} 
                  onFilterSelect={applyFilterToPage}
                  onApplyAll={applyFilterToAll}
                  isProcessing={!!batchProgress?.active}
                />
                {mobileMenu === 'filters' && <div className="fixed inset-0 bg-black/40 -z-10" onClick={() => setMobileMenu('none')} />}
              </div>

              {mobileMenu === 'pages' && (
                <div className="fixed inset-x-0 bottom-0 z-50 h-[70vh] bg-white rounded-t-[2.5rem] shadow-2xl flex flex-col">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Document Pages</h3>
                    <button onClick={() => setMobileMenu('none')} className="p-2 bg-slate-100 rounded-full"><X size={18} /></button>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <ThumbnailList docId={activeDoc.id} pdfProxy={pdfCache.current.get(activeDoc.id)} pages={activeDoc.pages} activeIndex={activeDoc.activePageIndex} onPageSelect={(idx) => { setState(prev => ({ ...prev, documents: { ...prev.documents, [prev.activeDocId!]: { ...prev.documents[prev.activeDocId!], activePageIndex: idx } } })); setMobileMenu('none'); }} />
                  </div>
                  <div className="fixed inset-0 bg-black/40 -z-10" onClick={() => setMobileMenu('none')} />
                </div>
              )}
            </>
          ) : null}
        </div>
      </main>

      {batchProgress && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] animate-in slide-in-from-top-4 duration-300 w-[90%] md:w-auto">
          <div className="bg-white px-6 py-4 rounded-3xl shadow-2xl border border-slate-100 flex items-center gap-4">
             <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
               {batchProgress.current === batchProgress.total ? <CheckCircle size={24} /> : <Loader2 size={24} className="animate-spin" />}
             </div>
             <div className="flex-1 min-w-0 pr-4">
               <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">
                {batchProgress.current === batchProgress.total ? 'Sync Complete' : 'Syncing Pages...'}
               </h4>
               <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden mt-1">
                 <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }} />
               </div>
             </div>
          </div>
        </div>
      )}

      {exportProgress !== null && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center w-full max-w-sm">
            <div className="relative w-24 h-24 mb-6">
              <svg className="w-full h-full -rotate-90">
                <circle className="text-slate-100" strokeWidth="8" stroke="currentColor" fill="transparent" r="40" cx="48" cy="48" />
                <circle className="text-emerald-500 transition-all duration-300" strokeWidth="8" strokeDasharray={2 * Math.PI * 40} strokeDashoffset={2 * Math.PI * 40 * (1 - exportProgress / 100)} strokeLinecap="round" stroke="currentColor" fill="transparent" r="40" cx="48" cy="48" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-black text-slate-800">{exportProgress}%</span>
            </div>
            <h3 className="text-xl font-black text-slate-800 tracking-tight">Exporting Scan</h3>
            <p className="text-[10px] text-slate-400 mt-2 text-center uppercase font-black tracking-widest">{isLowSize ? 'Turbo Eco Mode (Instant)' : 'HD Studio Rendering'}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
