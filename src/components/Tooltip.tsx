import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface TooltipProps {
  children: React.ReactNode;
  text: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const Tooltip = ({ children, text, position = 'bottom' }: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasClicked, setHasClicked] = useState(false);

  const handleMouseEnter = () => {
    setIsVisible(true);
    setHasClicked(false);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
    setHasClicked(false);
  };

  const handleClick = () => {
    setIsVisible(false);
    setHasClicked(true);
  };

  // Determine positioning classes
  const getPositionClasses = () => {
    switch (position) {
      case 'top': return 'bottom-full mb-3 left-1/2 -translate-x-1/2';
      case 'bottom': return 'top-full mt-3 left-1/2 -translate-x-1/2';
      case 'left': return 'right-full mr-3 top-1/2 -translate-y-1/2';
      case 'right': return 'left-full ml-3 top-1/2 -translate-y-1/2';
      default: return 'top-full mt-3 left-1/2 -translate-x-1/2';
    }
  };

  const getArrowClasses = () => {
    switch (position) {
      case 'top': return '-bottom-1.5 left-1/2 -translate-x-1/2 border-t-[7px] border-t-[#1a1a1a] border-x-[7px] border-x-transparent';
      case 'bottom': return '-top-1.5 left-1/2 -translate-x-1/2 border-b-[7px] border-b-[#1a1a1a] border-x-[7px] border-x-transparent';
      case 'left': return '-right-1.5 top-1/2 -translate-y-1/2 border-l-[7px] border-l-[#1a1a1a] border-y-[7px] border-y-transparent';
      case 'right': return '-left-1.5 top-1/2 -translate-y-1/2 border-r-[7px] border-r-[#1a1a1a] border-y-[7px] border-y-transparent';
      default: return '-top-1.5 left-1/2 -translate-x-1/2 border-b-[7px] border-b-[#1a1a1a] border-x-[7px] border-x-transparent';
    }
  };

  const getInitialAnimation = () => {
    if (position === 'top') return { opacity: 0, y: 5, scale: 0.95 };
    if (position === 'bottom') return { opacity: 0, y: -5, scale: 0.95 };
    if (position === 'left') return { opacity: 0, x: 5, scale: 0.95 };
    if (position === 'right') return { opacity: 0, x: -5, scale: 0.95 };
    return { opacity: 0, y: -5, scale: 0.95 };
  };

  return (
    <span 
      className="relative inline-flex items-center justify-center shrink-0" 
      onMouseEnter={handleMouseEnter} 
      onMouseLeave={handleMouseLeave}
      onClickCapture={handleClick}
    >
      {children}
      <AnimatePresence>
        {isVisible && !hasClicked && (
          <motion.span
            initial={getInitialAnimation()}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={getInitialAnimation()}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className={`absolute ${getPositionClasses()} px-4 py-2 bg-[#1a1a1a] text-white text-[13.5px] rounded-[14px] whitespace-nowrap z-[100] font-medium antialiased border border-white/10`}
            dir="rtl"
          >
            {text}
            <span className={`absolute ${getArrowClasses()}`} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};
