import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Quote, Globe } from "lucide-react";
import { createPortal } from "react-dom";

interface SelectionMenuProps {
  onQuoteText: (text: string) => void;
  onGenerateImage: (text: string) => void;
}

export const SelectionMenu: React.FC<SelectionMenuProps> = ({ onQuoteText, onGenerateImage }) => {
  const [selection, setSelection] = useState<{ text: string, x: number, y: number } | null>(null);

  useEffect(() => {
    const handleMouseUp = () => {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) {
        // Restriction: Only show if selection is inside a model (AI) message
        const anchorNode = sel.anchorNode;
        if (!anchorNode) return;
        
        const parentElement = anchorNode instanceof Element ? anchorNode : anchorNode.parentElement;
        const modelContainer = parentElement?.closest('[data-role="assistant"], [data-role="model"]');
        
        if (!modelContainer) {
          setSelection(null);
          return;
        }

        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        setSelection({
          text: sel.toString().trim(),
          x: rect.left + rect.width / 2,
          y: rect.top - 45
        });
      } else {
        setSelection(null);
      }
    };

    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.toString().trim().length === 0) {
        setSelection(null);
      }
    };

    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  if (!selection) return null;

  return createPortal(
    <AnimatePresence mode="wait">
      <div 
        style={{ 
          position: 'fixed',
          left: selection.x,
          top: selection.y,
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'flex',
          gap: '8px'
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        <motion.button
          key="quote-button"
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          onClick={(e) => {
            e.stopPropagation();
            onQuoteText(selection.text);
            setSelection(null);
            window.getSelection()?.removeAllRanges();
          }}
          className="bg-white border border-slate-200 rounded-full px-4 py-2 shadow-xl flex items-center gap-2 text-slate-700 hover:bg-slate-50 transition-all font-sans font-bold text-xs"
        >
          <div className="flex items-center justify-center p-1 bg-slate-100 rounded-md">
            <Quote className="w-3 h-3 rotate-180 text-black fill-black" strokeWidth={3} />
          </div>
          <span>שאל את ספרא</span>
        </motion.button>

        <motion.button
          key="image-button"
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          onClick={(e) => {
            e.stopPropagation();
            onGenerateImage(selection.text);
            setSelection(null);
            window.getSelection()?.removeAllRanges();
          }}
          className="bg-white border border-slate-200 rounded-full px-4 py-2 shadow-xl flex items-center gap-2 text-slate-700 hover:bg-slate-50 transition-all font-sans font-bold text-xs"
        >
          <div className="flex items-center justify-center p-1 bg-emerald-50 rounded-md">
            <Globe className="w-3 h-3 text-emerald-600" />
          </div>
          <span>יצירת תמונה</span>
        </motion.button>
      </div>
    </AnimatePresence>,
    document.body
  );
};
