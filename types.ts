export type FilterType = 
  | 'none' 
  | 'original' 
  | 'magic_clean' 
  | 'magic_white' 
  | 'ultra_white'
  | 'text_bold' 
  | 'text_bold_plus'
  | 'line_art'
  | 'blueprint' 
  | 'background_clean'
  | 'bw' 
  | 'grayscale' 
  | 'enhance' 
  | 'auto_contrast' 
  | 'dark_to_light' 
  | 'switch_dark_text'
  | 'ink_saver';

export type DocumentType = 'pdf' | 'images';

export interface PageMetadata {
  index: number;
  filter: FilterType;
  dimensions: { width: number; height: number };
}

export interface DocumentState {
  id: string;
  name: string;
  type: DocumentType;
  file?: File; 
  imageFiles?: File[]; 
  pages: PageMetadata[]; 
  activePageIndex: number;
  status: 'idle' | 'loading' | 'ready' | 'error';
  numPages: number;
  autoCropEnabled?: boolean; 
}

export interface AppState {
  documents: Record<string, DocumentState>;
  activeDocId: string | null;
  isAddingNew: boolean;
}

export interface FilterOption {
  id: FilterType;
  label: string;
  description: string;
  css: string;
  iconName: string;
  category: '1. Print Ready' | '2. Magic Scan' | '3. Eco & Specialist' | '4. Basic Tools';
}

export const FILTERS: FilterOption[] = [
  // --- PRINT READY (TOP PRIORITY) ---
  { 
    id: 'bw', 
    label: 'Clean B&W Print', 
    description: 'Perfect for printing text', 
    css: 'grayscale(1) contrast(3) brightness(1.1)',
    iconName: 'FileText',
    category: '1. Print Ready'
  },
  { 
    id: 'ultra_white', 
    label: 'Pure White Paper', 
    description: 'Removes grey/shadows', 
    css: 'grayscale(1) contrast(4) brightness(1.5)',
    iconName: 'Sun',
    category: '1. Print Ready'
  },
  { 
    id: 'text_bold_plus', 
    label: 'Super Dark Text', 
    description: 'Fixes very light or old text', 
    css: 'grayscale(1) contrast(6) brightness(0.7)',
    iconName: 'FileText',
    category: '1. Print Ready'
  },
  { 
    id: 'line_art', 
    label: 'Sharp Drawing', 
    description: 'Crisp edges for sketches', 
    css: 'grayscale(1) contrast(200) brightness(1.2)',
    iconName: 'Layers',
    category: '1. Print Ready'
  },

  // --- MAGIC SCAN (POPULAR) ---
  { 
    id: 'magic_clean', 
    label: 'Magic Color Scan', 
    description: 'Professional photo look', 
    css: 'contrast(2.2) brightness(1.1) grayscale(0)',
    iconName: 'Sparkles',
    category: '2. Magic Scan'
  },
  { 
    id: 'magic_white', 
    label: 'Magic Document', 
    description: 'Clear white scan (CamScanner style)', 
    css: 'contrast(2.5) brightness(1.25) grayscale(1)',
    iconName: 'Sun',
    category: '2. Magic Scan'
  },
  { 
    id: 'background_clean', 
    label: 'Clear Background', 
    description: 'Deletes stains and marks', 
    css: 'contrast(1.6) brightness(1.2) saturate(0.4)',
    iconName: 'Sparkles',
    category: '2. Magic Scan'
  },

  // --- ECO & SPECIALIST ---
  { 
    id: 'ink_saver', 
    label: 'Save Printer Ink', 
    description: 'Lighter text to save ink', 
    css: 'brightness(1.3) contrast(0.9) grayscale(1)',
    iconName: 'Sparkles',
    category: '3. Eco & Specialist'
  },
  { 
    id: 'dark_to_light', 
    label: 'Dark to White', 
    description: 'Turns dark pages into white', 
    css: 'invert(1) contrast(0.95) brightness(1.1)',
    iconName: 'SunMoon',
    category: '3. Eco & Specialist'
  },
  { 
    id: 'switch_dark_text', 
    label: 'Invert Fix', 
    description: 'Fixes negative color docs', 
    css: 'invert(1) contrast(1.8) brightness(0.85) grayscale(1)',
    iconName: 'SunMoon',
    category: '3. Eco & Specialist'
  },
  { 
    id: 'blueprint', 
    label: 'Blueprint Mode', 
    description: 'Technical drawing visibility', 
    css: 'grayscale(1) contrast(4) brightness(1.3) invert(0)',
    iconName: 'Layers',
    category: '3. Eco & Specialist'
  },

  // --- BASIC TOOLS (BOTTOM) ---
  { 
    id: 'none', 
    label: 'Original (No Filter)', 
    description: 'The actual scanned file', 
    css: 'none',
    iconName: 'Ban',
    category: '4. Basic Tools'
  },
  { 
    id: 'original', 
    label: 'Auto Light Fix', 
    description: 'Simple brightness correction', 
    css: 'brightness(1.05) contrast(1.05)',
    iconName: 'Image',
    category: '4. Basic Tools'
  },
  { 
    id: 'grayscale', 
    label: 'Standard Grey', 
    description: 'Simple black and white', 
    css: 'grayscale(1) contrast(1.1) brightness(1.05)',
    iconName: 'Moon',
    category: '4. Basic Tools'
  },
  { 
    id: 'enhance', 
    label: 'Vivid Colors', 
    description: 'Makes colors pop and bright', 
    css: 'brightness(1.1) contrast(1.1) saturate(1.2)',
    iconName: 'Sparkles',
    category: '4. Basic Tools'
  },
  { 
    id: 'auto_contrast', 
    label: 'High Contrast', 
    description: 'Harder lights and darks', 
    css: 'contrast(1.35) brightness(1.05)',
    iconName: 'Sun',
    category: '4. Basic Tools'
  }
];