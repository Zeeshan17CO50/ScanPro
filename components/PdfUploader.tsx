import React, { useState, useRef } from 'react';
import { Upload, FileUp, Sparkles, FileText, X, Image as ImageIcon, Box } from 'lucide-react';

interface PdfUploaderProps {
  onFilesSelected: (files: File[]) => void;
  onCancel?: () => void;
}

const PdfUploader: React.FC<PdfUploaderProps> = ({ onFilesSelected, onCancel }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    // Fix: Explicitly cast Array.from result to File[] to avoid 'unknown' type errors in strict mode
    const files = (Array.from(e.dataTransfer.files) as File[]).filter(f => 
      f.type === 'application/pdf' || 
      f.type.startsWith('image/') || 
      f.name.toLowerCase().endsWith('.zip')
    );
    if (files.length > 0) {
      onFilesSelected(files);
    } else {
      alert('Please upload valid PDF, Image or ZIP files.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Fix: Explicitly cast Array.from result to File[] to avoid 'unknown' type errors in strict mode
    const files = (Array.from(e.target.files || []) as File[]).filter(f => 
      f.type === 'application/pdf' || 
      f.type.startsWith('image/') || 
      f.name.toLowerCase().endsWith('.zip')
    );
    if (files.length > 0) {
      onFilesSelected(files);
    }
  };

  return (
    <div className="w-full max-w-3xl animate-in fade-in zoom-in duration-300 relative">
      {onCancel && (
        <button 
          onClick={onCancel}
          className="absolute -top-4 -right-4 w-10 h-10 bg-white shadow-xl rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 transition-colors z-10"
        >
          <X size={20} />
        </button>
      )}

      <div className="text-center mb-8">
        <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-3">Import Documents</h2>
        <p className="text-slate-500 max-w-lg mx-auto font-medium">
          Upload PDF files, high-res photos, or ZIP archives containing scanned documents. Each batch can be enhanced with professional studio filters.
        </p>
      </div>

      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative group cursor-pointer rounded-[2.5rem] border-2 border-dashed transition-all duration-500 p-16 flex flex-col items-center justify-center bg-white
          ${isDragging 
            ? 'border-emerald-500 bg-emerald-50 scale-[1.03] shadow-2xl shadow-emerald-100' 
            : 'border-slate-200 hover:border-emerald-400 hover:bg-slate-50/50 shadow-2xl shadow-slate-200/50'}`}
      >
        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/pdf,image/*,.zip"
          multiple
          className="hidden"
        />

        <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mb-8 transition-all group-hover:scale-110 group-hover:rotate-6 group-hover:bg-emerald-100 shadow-inner">
          <Upload size={48} strokeWidth={2.5} />
        </div>
        
        <h3 className="text-2xl font-black text-slate-800 mb-2">Click or Drop Files</h3>
        <p className="text-sm font-bold text-slate-400 tracking-wide uppercase">PDF, Image, or ZIP Supported</p>
        
        <div className="mt-8 flex items-center gap-3 px-6 py-2 bg-emerald-50/50 rounded-full border border-emerald-100">
           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
           <span className="text-[10px] font-black text-emerald-700 tracking-widest uppercase">Privacy Secured: Processing remains local</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
        <FeatureItem 
          icon={<ImageIcon className="text-blue-500" size={20} />} 
          title="Image & Photos" 
          desc="Convert snapshots to studio-grade docs"
        />
        <FeatureItem 
          icon={<Box className="text-amber-500" size={20} />} 
          title="ZIP Support" 
          desc="Batch process entire folders at once"
        />
        <FeatureItem 
          icon={<FileText className="text-emerald-500" size={20} />} 
          title="Merged PDF" 
          desc="Export all images into one clean PDF"
        />
      </div>
    </div>
  );
};

const FeatureItem = ({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) => (
  <div className="bg-white p-6 rounded-3xl shadow-lg shadow-slate-200/20 border border-slate-100 text-left hover:-translate-y-1 transition-all duration-300 group">
    <div className="bg-slate-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-emerald-50 transition-colors">
      {icon}
    </div>
    <h4 className="font-bold text-slate-800 mb-1">{title}</h4>
    <p className="text-xs text-slate-400 leading-relaxed font-medium">{desc}</p>
  </div>
);

export default PdfUploader;