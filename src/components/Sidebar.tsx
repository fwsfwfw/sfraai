import React, { useState, useEffect } from "react";
import { ChatSession } from "../types";
import { motion } from "motion/react";
import { Tooltip } from "./Tooltip";
import { 
  Plus, 
  Search, 
  Menu,
  FolderHeart, 
  FolderIcon, 
  Settings, 
  HelpCircle, 
  MoreHorizontal, 
  Trash2, 
  Sparkles,
  BookOpen,
  SlidersHorizontal,
  ChevronDown,
  Bell,
  BellOff,
  MoreVertical,
  Pin,
  Edit2,
  Share,
  Settings as SettingsGearIcon,
  Sun,
  Moon,
  Laptop,
  User as UserIcon,
  ChevronLeft,
  LogOut,
  History,
  Upload,
  Activity,
  Loader2,
  Diamond,
  Link,
  Archive,
  Rss,
  MessageSquare,
  MapPin
} from "lucide-react";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
  isOpen: boolean;
  isLoadingSessions?: boolean;
  onClose: () => void;
  onOpenPersonalSettings?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onClearAll,
  isOpen,
  isLoadingSessions,
  onClose,
  onOpenPersonalSettings,
  onLogout
}) => {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "denied"
  );
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openSettingsPopup, setOpenSettingsPopup] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<'light' | 'dark' | 'system'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('user-theme') as 'light' | 'dark' | 'system') || 'light';
    }
    return 'light';
  });
  const [locationName, setLocationName] = useState("באר שבע, ישראל");

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user-theme', selectedTheme);
    }
    
    if (selectedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (selectedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [selectedTheme]);

  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`, {
              headers: { 'Accept-Language': 'he' }
            });
            const data = await res.json();
            const city = data.address.city || data.address.town || data.address.village || data.address.suburb || "מיקום לא ידוע";
            setLocationName(`${city}, ישראל`);
          } catch (e) {
            console.error("Geolocation error:", e);
          }
        },
        (err) => {
          console.warn("Geolocation denied:", err);
        }
      );
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = () => {
      setOpenMenuId(null);
      setOpenSettingsPopup(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission !== notifPermission) {
          setNotifPermission(Notification.permission);
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [notifPermission]);

  const handleRequestNotif = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const resp = await Notification.requestPermission();
      setNotifPermission(resp);
    }
  };

  const filteredSessions = sessions.filter(session => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    
    // Check title
    if (session.title.toLowerCase().includes(query)) return true;
    
    // Check message content (Deep Search)
    return session.messages.some(msg => msg.text.toLowerCase().includes(query));
  });

  const highlightMatches = (text: string, query: string) => {
    if (!query || !query.trim()) return text;
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === query.toLowerCase() 
            ? <span key={i} className="bg-yellow-200 text-black px-0.5 rounded-sm font-semibold">{part}</span> 
            : part
        )}
      </>
    );
  };

  return (
    <motion.div
      initial={{ width: 0, minWidth: 0, x: "100%" }}
      animate={{ width: isOpen ? 288 : 64, minWidth: isOpen ? 288 : 64, x: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed md:static inset-y-0 right-0 z-50 flex flex-col bg-[#f0f4f9] border-l border-slate-200/60 text-slate-800 font-sans overflow-visible"
      dir="rtl"
    >
      <div className={`${isOpen ? 'w-[288px]' : 'w-[64px]'} h-full shrink-0 flex flex-col overflow-visible`}>
      {/* Sidebar Header with Google Gemini Sparkle Star and Brand */}
      <div className={`h-14 px-4 flex items-center gap-0 shrink-0 ${isOpen ? "justify-start" : "justify-center"}`}>
        <Tooltip text={isOpen ? "סגור סרגל צד" : "פתח סרגל צד"}>
          <button 
            onClick={onClose} 
            className="relative z-20 p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 rounded-lg transition cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </Tooltip>
        
        {isOpen && (
          <div className="flex items-center cursor-pointer relative z-10" onClick={onNewSession}>
            <img 
              src="https://i.ibb.co/MrQ7rVW/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png" 
              alt="Sefra" 
              className="h-[98px] w-auto object-contain brightness-110 p-0 m-0 mr-[-41px]"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
      </div>

      {/* "New Chat" Capsule Button */}
      <div className="px-3 pt-2 pb-3">
        <Tooltip text="התחלת שיחה חדשה">
          <button
            onClick={() => {
              onNewSession();
              if (window.innerWidth < 768) onClose();
              setSearchQuery("");
              setIsSearching(false);
            }}
            className={`flex items-center justify-center bg-white hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-full transition duration-150 group shadow-xs border border-slate-200/50 active:scale-98 cursor-pointer ${
              isOpen ? "w-full py-2.5 px-4 text-[15px]" : "w-10 h-10 mx-auto"
            }`}
          >
            {isOpen ? (
              <span className="group-hover:text-blue-800 font-bold whitespace-nowrap">שיחה חדשה</span>
            ) : (
              <Plus className="w-5 h-5 group-hover:text-blue-600" />
            )}
          </button>
        </Tooltip>
      </div>

      {/* Main Sidebar body */}
      <div className={`flex-1 flex flex-col px-2 py-1 space-y-4 min-h-0 ${!isOpen && "items-center"}`}>
        {/* Quick Utilities List */}
        <div className="space-y-0.5 shrink-0 w-full">
          {isOpen ? (
            <>
              <div className="relative px-2">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="חיפוש שיחות..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearching(!!e.target.value);
                  }}
                  className="w-full bg-white/50 border border-slate-200 rounded-full py-1.5 pr-9 pl-4 text-[14.5px] font-medium placeholder-slate-400 outline-none focus:bg-white focus:border-blue-300 transition-all font-sans"
                />
              </div>
              <button className="w-full flex items-center gap-3 px-3 py-1.5 rounded-full text-slate-700 hover:bg-slate-200/50 transition text-right text-[14.5px] font-medium cursor-pointer">
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span>ספריית ספריא</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button onClick={onClose} className="p-2 text-slate-500 hover:bg-slate-200/50 rounded-lg transition"><Search className="w-5 h-5" /></button>
              <button className="p-2 text-slate-500 hover:bg-slate-200/50 rounded-lg transition"><BookOpen className="w-5 h-5" /></button>
            </div>
          )}
        </div>

        {/* Recent History list */}
        {isOpen && (
          <div className="flex-1 flex flex-col min-h-0 space-y-1">
            <div className="px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex justify-between items-center shrink-0">
              <span>{isSearching ? "תוצאות חיפוש" : "מהזמן האחרון"}</span>
              {isSearching && (
                <button onClick={() => { setSearchQuery(""); setIsSearching(false); }} className="text-[10px] text-blue-600 hover:underline cursor-pointer">
                  נקה
                </button>
              )}
            </div>
            <div className="flex-1 space-y-0.5 pr-0.5 custom-scrollbar pb-20 overflow-y-auto overflow-x-visible">
              {isLoadingSessions ? (
                <div className="flex justify-center pt-5">
                  <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
                </div>
              ) : filteredSessions.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  {isSearching ? "לא נמצאו שיחות מתאימות." : "אין שיחות קודמות."}
                </div>
              ) : (
                filteredSessions.map((session) => {
                  const isActive = activeSessionId === session.id;
                  let snippet = null;
                  if (isSearching && searchQuery) {
                    const matchMsg = session.messages.find(m => m.text.toLowerCase().includes(searchQuery.toLowerCase()));
                    if (matchMsg) {
                      const idx = matchMsg.text.toLowerCase().indexOf(searchQuery.toLowerCase());
                      const start = Math.max(0, idx - 15);
                      const end = Math.min(matchMsg.text.length, idx + 25);
                      snippet = matchMsg.text.substring(start, end);
                      if (start > 0) snippet = "..." + snippet;
                      if (end < matchMsg.text.length) snippet = snippet + "...";
                    }
                  }

                  return (
                    <div
                      key={session.id}
                      onClick={() => {
                        onSelectSession(session.id);
                        if (window.innerWidth < 768) onClose();
                      }}
                      className={`group relative flex flex-col items-start rounded-xl pl-2 pr-4 py-2 transition text-right cursor-pointer ${
                        isActive
                          ? "bg-[#e2eafd] text-slate-900"
                          : "text-slate-700 hover:bg-slate-200/60"
                      }`}
                    >
                      <div className="w-full flex items-start justify-between min-w-0">
                        <span className={`flex-1 text-right text-[14.5px] min-w-0 leading-tight ${isActive ? 'font-bold' : 'font-medium'} line-clamp-2 overflow-hidden`}>
                          {session.title === "ביצירת כותרת..." ? (
                            <span className="text-slate-400 italic animate-pulse">{session.title}</span>
                          ) : (
                            <TypewriterText text={highlightMatches(session.title || "שיחה ריקה", searchQuery)} shouldAnimate={session.isNew} />
                          )}
                        </span>
                        
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === session.id ? null : session.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 hover:bg-slate-300/40 p-1 rounded-full transition shrink-0 ml-[2px] cursor-pointer text-slate-500"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          
                          {openMenuId === session.id && (
                            <div className="absolute left-0 top-full mt-1 w-[180px] bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 z-[9999] py-1.5 flex flex-col items-stretch divide-y divide-slate-100/60 text-right dir-rtl">
                              <button className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-[14px] font-medium text-slate-700 transition">
                                <Share className="w-4 h-4 text-slate-500 shrink-0" />
                                <span>שיתוף השיחה</span>
                              </button>
                              <button className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-[14px] font-medium text-slate-700 transition">
                                <Pin className="w-4 h-4 text-slate-500 shrink-0" />
                                <span>הצמדה</span>
                              </button>
                              <button className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-[14px] font-medium text-slate-700 transition">
                                <Edit2 className="w-4 h-4 text-slate-500 shrink-0" />
                                <span>שינוי השם</span>
                              </button>
                              <button className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-[14px] font-medium text-slate-700 transition">
                                <FolderIcon className="w-4 h-4 text-slate-500 shrink-0" />
                                <span>הוספה לתיקייה</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(null);
                                  onDeleteSession(session.id);
                                }}
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 text-[14px] font-medium text-slate-700 hover:text-red-600 transition"
                              >
                                <Trash2 className="w-4 h-4 text-slate-500 group-hover:text-red-500 shrink-0" />
                                <span>מחיקה</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      {snippet && (
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate w-full text-right font-medium">
                          {highlightMatches(snippet, searchQuery)}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      <div className={`p-4 border-t border-slate-200/50 bg-[#e9eef6]/50 flex flex-col gap-2 ${!isOpen && "items-center px-2"}`}>
        <div className={`flex items-center pt-2 ${isOpen ? "justify-between" : "flex-col items-center gap-3"}`}>
          <div className={`flex items-center gap-2.5 ${!isOpen && "flex-col"}`}>
            {isOpen && (
              <div className="text-right flex items-center gap-2 justify-end">
                <span className="block text-[15px] font-bold text-slate-800 leading-tight">
                  {typeof window !== 'undefined' ? (JSON.parse(localStorage.getItem('currentUser') || 'null')?.name || 'יהונתן קרפל') : 'יהונתן קרפל'}
                </span>
                <img 
                  src="https://i.ibb.co/hLq0VqZ/safenet-logo.png" 
                  alt="Safenet" 
                  className="w-5 h-5 object-contain"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
            )}
            
            <div className="w-8 h-8 rounded-full bg-[#0D8ABC] shadow-md border border-white/40 flex items-center justify-center shrink-0 overflow-hidden">
               {typeof window !== 'undefined' && JSON.parse(localStorage.getItem('currentUser') || 'null')?.avatarUrl ? (
                 <img src={JSON.parse(localStorage.getItem('currentUser') || 'null').avatarUrl} className="w-full h-full object-cover" alt="User" />
               ) : (
                 <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(JSON.parse(localStorage.getItem('currentUser') || 'null')?.name || 'User')}&background=0D8ABC&color=fff`} className="w-full h-full" alt="User" />
               )}
            </div>
            
            {!isOpen && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPersonalSettings?.();
                }}
                className="text-slate-500 hover:text-slate-800 p-1 rounded-full hover:bg-slate-200 transition cursor-pointer"
              >
                 <SettingsGearIcon className="w-5 h-5" />
              </button>
            )}
          </div>

          {isOpen ? (
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenSettingsPopup(!openSettingsPopup);
                }}
                className={`text-slate-500 hover:text-slate-800 p-1 rounded-full hover:bg-slate-200 transition cursor-pointer ${openSettingsPopup ? 'bg-slate-200 text-slate-800' : ''}`}
              >
                <SettingsGearIcon className="w-5 h-5" />
              </button>

              {openSettingsPopup && (
                <div 
                  className="absolute bottom-0 right-[calc(100%+12px)] w-[280px] bg-white rounded-[24px] shadow-[0_4px_24px_rgba(0,0,0,0.1)] border border-slate-100/50 z-[9999] py-3 flex flex-col items-stretch text-right dir-rtl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button className="flex items-center gap-3 w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right">
                    <History className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                    <span className="text-[14px] text-slate-800">היסטוריה</span>
                  </button>
                  
                  <button 
                    onClick={() => {
                      setOpenSettingsPopup(false);
                      onOpenPersonalSettings?.();
                    }}
                    className="flex items-center gap-3 w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right"
                  >
                    <UserIcon className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                    <span className="text-[14px] text-slate-800">ספרא AI מותאם אישי</span>
                  </button>

                  <button 
                    onClick={() => setSelectedTheme(selectedTheme === 'dark' ? 'light' : 'dark')}
                    className="flex items-center justify-between w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right mt-1"
                  >
                    <div className="flex items-center gap-3">
                      <Sun className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                      <span className="text-[14px] text-slate-800">עיצוב</span>
                    </div>
                    <ChevronLeft className="w-[14px] h-[14px] text-slate-500" />
                  </button>

                  <button className="flex items-center gap-3 w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right">
                    <Archive className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                    <span className="text-[14px] text-slate-800">הצגת המינויים</span>
                  </button>

                  <button className="flex items-center gap-3 w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right">
                    <MessageSquare className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                    <span className="text-[14px] text-slate-800">שליחת משוב</span>
                  </button>

                  <button className="flex items-center justify-between w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right">
                    <div className="flex items-center gap-3">
                      <HelpCircle className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                      <span className="text-[14px] text-slate-800">עזרה</span>
                    </div>
                    <ChevronLeft className="w-[14px] h-[14px] text-slate-500" />
                  </button>
                  
                  <button 
                    onClick={() => {
                      setOpenSettingsPopup(false);
                      onLogout?.();
                    }}
                    className="flex items-center gap-3 w-full px-5 py-2.5 hover:bg-slate-50 transition group text-right mt-1 border-t border-slate-100 pt-3"
                  >
                    <LogOut className="w-[18px] h-[18px] text-slate-800" strokeWidth={2} />
                    <span className="text-[14px] text-slate-800">התנתקות</span>
                  </button>

                  <div className="mt-2 pt-2 px-5 flex flex-col gap-1 items-center justify-center text-center">
                     <span className="text-[12px] text-blue-600 font-medium">{locationName}</span>
                     <span className="text-[12px] text-slate-500">על סמך המקומות שלך (בית)</span>
                     <span className="text-[12px] text-slate-500 font-medium cursor-pointer hover:underline">עדכון המיקום</span>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
      </div>
    </motion.div>
  );
};

const TypewriterText: React.FC<{ text: React.ReactNode, shouldAnimate?: boolean }> = ({ text, shouldAnimate = true }) => {
  const [displayText, setDisplayText] = useState<string>(shouldAnimate ? "" : (typeof text === "string" ? text : ""));
  const fullText = typeof text === "string" ? text : "";
  const [isDone, setIsDone] = useState(!shouldAnimate || typeof text !== "string");

  useEffect(() => {
    if (!shouldAnimate || typeof text !== "string") {
      setDisplayText(typeof text === "string" ? text : "");
      setIsDone(true);
      return;
    }

    setDisplayText("");
    setIsDone(false);
    
    let i = 0;
    const interval = setInterval(() => {
      setDisplayText(fullText.substring(0, i + 1));
      i++;
      if (i >= fullText.length) {
        clearInterval(interval);
        setIsDone(true);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [fullText, text, shouldAnimate]);

  if (isDone) return <>{text}</>;

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="inline-block"
    >
      {displayText}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-0.5 h-3.5 bg-blue-500 mr-0.5 align-middle"
      />
    </motion.span>
  );
};
