import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Info } from 'lucide-react';
import { ToastMessage } from '../../types/jarvis';

interface ToastPillProps {
  toast: ToastMessage | null;
}

export const ToastPill: React.FC<ToastPillProps> = ({ toast }) => {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] pointer-events-none px-4">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-center gap-2.5 bg-white text-[#0b110d] px-4 py-2.5 rounded-full shadow-[0_14px_38px_rgba(0,0,0,0.45)] border border-black/10"
            role="status"
            aria-live="polite"
          >
            {toast.variant === 'success' && (
              <span className="w-5 h-5 rounded-full bg-[#dcff3c] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 text-[#050505] stroke-[2.7]" />
              </span>
            )}
            {toast.variant === 'error' && (
              <span className="w-5 h-5 rounded-full bg-[#ff4d4d]/15 text-[#d92626] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5" />
              </span>
            )}
            {toast.variant === 'info' && (
              <span className="w-5 h-5 rounded-full bg-[#050505]/10 text-[#050505] flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="text-xs sm:text-sm font-medium tracking-tight whitespace-nowrap">
              {toast.text}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
