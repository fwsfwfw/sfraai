import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { ChatSession, Message, Attachment, User, PersonalSettings } from "./types";
import { Sidebar } from "./components/Sidebar";
import { MessageItem, beautifySefariaSlug } from "./components/MessageItem";
import { SelectionMenu } from "./components/SelectionMenu";
import { Tooltip } from "./components/Tooltip";
import { PersonalSettingsModal } from "./components/PersonalSettingsModal";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, 
  Sparkles, 
  Menu, 
  HelpCircle, 
  Compass, 
  Search, 
  AlertTriangle,
  BookOpen,
  Cpu,
  Globe,
  Plus,
  Mic,
  ArrowUp,
  Youtube,
  Video,
  ChevronDown,
  X,
  History,
  Info,
  ArrowUpRight,
  Quote,
  Maximize2,
  Minimize2,
  Share,
  Eye,
  EyeOff
} from "lucide-react";

import { syncUserToSupabase, fetchUserFromSupabase } from "./supabase";

const isTanakh = (categories: string[]) => categories.some(c => ["Tanakh", "Torah", "Prophets", "Writings"].includes(c));
const isGemara = (categories: string[]) => categories.includes("Bavli") || categories.includes("Yerushalmi") || (categories.includes("Talmud") && categories.includes("Bavli"));
const isRashi = (slug: string, heTitle: string, categories: string[]) => 
  slug.toLowerCase().includes("rashi") || 
  slug.toLowerCase().includes("rashbam") ||
  heTitle.includes("רש\"י") || 
  heTitle.includes("רש״י") ||
  heTitle.includes("רשב\"ם") ||
  heTitle.includes("רשב״ם") ||
  categories.some(c => {
    const lc = c.toLowerCase();
    return lc.includes("rashi") || lc.includes("rashbam");
  });

// Function to safely extract youtube ID
const getYoutubeId = (url: string | null) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    try {
      const saved = sessionStorage.getItem("sf_active_sid");
      return saved === "new-chat" ? null : saved;
    } catch { return null; }
  });

  // Track activeSessionId in sessionStorage
  useEffect(() => {
    if (activeSessionId) {
      try { sessionStorage.setItem("sf_active_sid", activeSessionId); } catch {}
    } else {
      try { sessionStorage.setItem("sf_active_sid", "new-chat"); } catch {}
    }
  }, [activeSessionId]);
  const [isPersonalSettingsOpen, setIsPersonalSettingsOpen] = useState(false);
  const [quotedText, setQuotedText] = useState<string | null>(null);
  const [answerStyle, setAnswerStyle] = useState<'short' | 'neutral' | 'detailed'>('neutral');
  const [inputValue, setInputValue] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [generationStatus, setGenerationStatus] = useState<string>("מנסח תשובה...");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [modelDropdownOpen, setModelDropdownOpen] = useState<boolean>(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState<boolean>(false);
  const [selectedExtra, setSelectedExtra] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isGeneratingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = sessionStorage.getItem("sf_user");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [totalCostUsd, setTotalCostUsd] = useState<number>(0);
  const totalCostUsdRef = useRef<number>(0);

  // אחרי רענון — currentUser קיים מ-sessionStorage אבל sessions ריק
  // נטען את השיחות מ-Supabase אוטומטית
  useEffect(() => {
    if (!currentUser || sessions.length > 0) return;
    (async () => {
      setLoadingSessions(true);
      try {
        const data = await fetchUserFromSupabase(currentUser.username);
        if (data && data.sessions && data.sessions.length > 0) {
          const cleaned = data.sessions.map((s: any) => ({
            ...s,
            isNew: false,
            messages: s.messages
              .filter((m: any) => m.id !== "bot-temp-loader" && !m.isStreaming)
              .map((m: any) => ({ ...m, isStreaming: false, wasTyped: true }))
          }));
          setSessions(cleaned);
          const savedSid = sessionStorage.getItem("sf_active_sid");
          if (savedSid === "new-chat") {
            setActiveSessionId(null);
          } else if (savedSid && cleaned.some((s: ChatSession) => s.id === savedSid)) {
            setActiveSessionId(savedSid);
          } else {
            setActiveSessionId(cleaned[0].id);
          }
        }
        if (data && data.totalCostUsd) {
          setTotalCostUsd(data.totalCostUsd);
        }
      } catch (e) {
        console.error("Failed to reload sessions after refresh:", e);
      } finally {
        setLoadingSessions(false);
      }
    })();
  }, [currentUser?.username]);

  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authForm, setAuthForm] = useState({ name: "", username: "", phone: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsAuthLoading(true);

    try {
      if (isLoginMode) {
        if (authForm.username && authForm.password) {
          // Try fetching from Supabase first
          const supabaseData = await fetchUserFromSupabase(authForm.username, authForm.password);
          
          let targetUser = null;
          let sessionsToLoad = [];
          
          if (supabaseData && supabaseData.user) {
            targetUser = supabaseData.user;
            sessionsToLoad = supabaseData.sessions;
            if (supabaseData.totalCostUsd) {
              setTotalCostUsd(supabaseData.totalCostUsd);
            }
          } else {
            setAuthError("שם משתמש או סיסמה שגויים.");
            setIsAuthLoading(false);
            return;
          }
          
          if (targetUser) {
            setCurrentUser(targetUser);
            try { sessionStorage.setItem("sf_user", JSON.stringify(targetUser)); } catch {}
            
            if (sessionsToLoad && sessionsToLoad.length > 0) {
              // Clean loaded sessions: remove any stuck loaders, mark all as typed
              const cleanedSessions = sessionsToLoad.map((s: any) => ({
                ...s,
                isNew: false,
                messages: s.messages
                  .filter((m: any) => m.id !== "bot-temp-loader" && !m.isStreaming)
                  .map((m: any) => ({ ...m, isStreaming: false, wasTyped: true }))
              }));
              setSessions(cleanedSessions);
              const savedSid = sessionStorage.getItem("sf_active_sid");
              if (savedSid === "new-chat") {
                setActiveSessionId(null);
              } else if (savedSid && cleanedSessions.some((s: any) => s.id === savedSid)) {
                setActiveSessionId(savedSid);
              } else if (cleanedSessions.length > 0) {
                setActiveSessionId(cleanedSessions[0].id);
              }
            }
            
            if (typeof window !== "undefined" && "Notification" in window) {
              if (Notification.permission !== "granted" && Notification.permission !== "denied") {
                Notification.requestPermission();
              }
            }
          }
        }
      } else {
        if (authForm.name && authForm.username && authForm.phone && authForm.email && authForm.password) {
          // 1. Check if username already taken
          const existingUser = await fetchUserFromSupabase(authForm.username);
          if (existingUser) {
            setAuthError("שם המשתמש כבר קיים במערכת.");
            setIsAuthLoading(false);
            return;
          }

          // 2. Build the new user object
          const newUser: User = { 
            id: Math.random().toString(36).substring(2, 9),
            name: authForm.name, 
            username: authForm.username.trim().toLowerCase(),
            phone: authForm.phone,
            email: authForm.email,
            password: authForm.password,
            personalSettings: { aboutMe: "", halakhicAuthority: "neutral", customInstructions: "", apiKey: "" }
          };

          // 3. Save to Supabase and check that it actually worked
          const saved = await syncUserToSupabase(newUser, [], 0);

          if (!saved) {
            setAuthError("שגיאה בשמירת החשבון. בדוק חיבור לאינטרנט ונסה שוב.");
            setIsAuthLoading(false);
            return;
          }

          // 4. Verify the user was actually written — read it back
          const verify = await fetchUserFromSupabase(newUser.username);
          if (!verify || !verify.user) {
            setAuthError("החשבון לא נשמר כראוי. נסה שוב.");
            setIsAuthLoading(false);
            return;
          }

          // 5. Success — switch to login, pre-fill username
          const savedUsername = newUser.username;
          setIsLoginMode(true);
          setAuthForm({ name: "", username: savedUsername, phone: "", email: "", password: "" });
          setAuthError("✅ החשבון נוצר בהצלחה! כעת התחבר עם הפרטים שלך.");
        }
      }
    } catch (err) {
      setAuthError("אירעה שגיאה. נסה שנית בעוד רגע.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSavePersonalSettings = (settings: PersonalSettings) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, personalSettings: settings };
    setCurrentUser(updatedUser);
    try { sessionStorage.setItem("sf_user", JSON.stringify(updatedUser)); } catch {}
    
    // Save to Supabase as primary storage — use ref for always-current cost
    syncUserToSupabase(updatedUser, sessions, totalCostUsdRef.current);
  };

  // Keep totalCostUsdRef in sync so saveToStorage always uses the latest value
  useEffect(() => {
    totalCostUsdRef.current = totalCostUsd;
    // When cost changes and user is logged in, persist it to Supabase
    if (currentUser && totalCostUsd > 0) {
      syncUserToSupabase(currentUser, sessions, totalCostUsd);
    }
  }, [totalCostUsd]);

    const greetings = [
    "מה תרצה ללמוד היום?",
    "באיזו סוגיה תרצה להעמיק?",
    "איך אפשר לעזור בלימוד שלך היום?",
    "איזה נושא נחקור היום?"
  ];
  
  const [greetingMessage, setGreetingMessage] = useState(greetings[0]);
  useEffect(() => {
    if (currentUser) {
      setGreetingMessage(`${currentUser.name}, ${greetings[Math.floor(Math.random() * greetings.length)]}`);
    } else {
      setGreetingMessage(greetings[Math.floor(Math.random() * greetings.length)]);
    }
  }, [activeSessionId, currentUser]); // rotate when session changes or login

  useEffect(() => {
    const activeSession = sessions.find(s => s.id === activeSessionId);
    if (activeSession && activeSession.title && activeSession.title !== "שיחה חדשה") {
      document.title = `${activeSession.title} - ספרא AI`;
    } else {
      document.title = "ספרא AI";
    }
  }, [activeSessionId, sessions]);

  // Sefaria library state variables
  const [activeSefariaRef, setActiveSefariaRef] = useState<string | null>(null);
  const [activeSefariaQuote, setActiveSefariaQuote] = useState<string | null>(null);
  const [isSefariaChatLoading, setIsSefariaChatLoading] = useState(false);
  const [isSefariaDrawerFull, setIsSefariaDrawerFull] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ url: string, title?: string } | null>(null);
  const sidebarWasOpenRef = useRef<boolean>(true);

  useEffect(() => {
    if (activeVideo) {
      sidebarWasOpenRef.current = sidebarOpen;
      setSidebarOpen(false);
    } else {
      if (sidebarWasOpenRef.current) {
        setSidebarOpen(true);
      }
    }
  }, [!!activeVideo]);

  const sefariaAbortRef = useRef<AbortController | null>(null);

  const handleSefariaStopGeneration = () => {
    if (sefariaAbortRef.current) {
      sefariaAbortRef.current.abort();
      sefariaAbortRef.current = null;
      setIsSefariaChatLoading(false);
      setSefariaChatMessages(prev => [...prev, { role: 'assistant', content: "הפסקת את יצירת התשובה הזו." }]);
    }
  };

  const [sefariaChatMessages, setSefariaChatMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [sefariaChatInput, setSefariaChatInput] = useState("");
  const [selectionTooltip, setSelectionTooltip] = useState<{ x: number, y: number, text: string } | null>(null);

  const [sefariaData, setSefariaData] = useState<any | null>(null);
  const [sefariaLoading, setSefariaLoading] = useState<boolean>(false);
  const [sefariaError, setSefariaError] = useState<string | null>(null);
  const [matchDebugLog, setMatchDebugLog] = useState<string | null>(null);
  const refinedQuotesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (sefariaData && activeSefariaQuote) {
      // 1. Refine the quote using AI to ensure word-for-word exact match for perfect highlighting
      const refineQuote = async () => {
        if (refinedQuotesRef.current.has(activeSefariaQuote)) return;
        refinedQuotesRef.current.add(activeSefariaQuote);
        setMatchDebugLog(null);
        
        try {
          const flattenSefariaText = (text: any): string[] => {
            if (typeof text === "string") return [text];
            if (Array.isArray(text)) {
              return text.flatMap(item => flattenSefariaText(item));
            }
            return [];
          };
          let fullHeText = flattenSefariaText(sefariaData.he).join("\\n");
          if (fullHeText.length > 25000) fullHeText = fullHeText.slice(0, 25000);
          
          if (!fullHeText.trim()) return;

          const resp = await fetch("/ext/v1/match", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: fullHeText, quote: activeSefariaQuote, apiKey: currentUser?.personalSettings?.apiKey })
          });
          
          if (!resp.ok) {
            console.error("Quote match request failed with status:", resp.status);
            setMatchDebugLog(`בעיה בתקשורת מול שרת ה-AI. סטטוס: ${resp.status}`);
            return;
          }
          
          const contentType = resp.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
             console.error("Quote match request returned non-JSON response:", contentType);
             setMatchDebugLog(`ההתקשרות עם ה-AI נכשלה. התקבל סוג תוכן לא חוקי: ${contentType}`);
             return;
          }

          const res = await resp.json();
          if (res.exactQuote) {
             if (res.exactQuote !== activeSefariaQuote) {
                console.log("Refined AI Quote:", res.exactQuote);
                setActiveSefariaQuote(res.exactQuote);
             }
             
             // Check later if the highlight actually worked
             setTimeout(() => {
                const el = document.getElementById("sefaria-highlighted-quote");
                if (!el) {
                   setMatchDebugLog(`ה-AI מצא ציטוט חדש:\n"${res.exactQuote}"\nאבל הוא לא סומן כי עדיין אינו תואם לטקסט המקורי באופן מושלם.`);
                }
             }, 1000);
          } else {
             setMatchDebugLog(`ה-AI לא הצליח למצוא ציטוט מדויק בטקסט.\nייתכן שהציטוט חסר, או שהטקסט ארוך/משובש.\nתוצאת AI: ${res.exactQuote || "אין תוצאה"}`);
          }
        } catch (e: any) {
          console.error("AI Quote refinement failed:", e);
          setMatchDebugLog(`שגיאה בתיקון הציטוט: ${e.message}`);
        }
      };
      refineQuote();

      // 2. Scroll to the highlighted element
      setTimeout(() => {
        const el = document.getElementById("sefaria-highlighted-quote");
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 600); // longer timeout to allow for rendering and fonts
    }
  }, [sefariaData, activeSefariaQuote]);

  const handleSefariaClick = useCallback(async (refRaw: string, quote: string) => {
    // Decode incoming ref to avoid double encoding if it was already encoded in MessageItem
    const ref = (() => {
      try { return decodeURIComponent(refRaw.trim().replace(/\+/g, " ")); } catch { return refRaw.trim(); }
    })();

    // Clear previous chat context when opening a new source
    setSefariaChatMessages([]);
    setSefariaChatInput("");
    setSelectionTooltip(null);
    
    refinedQuotesRef.current.clear();
    
    // Helper to convert Hebrew indices (א, ב, יג) to numbers for Sefaria slugs
    const sanitizeHebrewInSlug = (s: string) => {
      const gimatria: Record<string, number> = {
        'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9,
        'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90,
        'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400
      };
      
      const parts = s.split(/([.,:_\s]|%2C)/i);
      return parts.map(part => {
        const cleanPart = part.replace(/[\"'״׳%]/g, "").trim();
        // Heuristic: only convert Hebrew words that are likely to be indices (1-3 chars)
        // This avoids mangling book titles like "שולחן" (5 chars) or "שבת" (3? wait, שבת is 3).
        // Actually, many tractates are 3-char. "שבת", "ברכות", "פסחים".
        // A better heuristic: if it looks like an index (often at the end or follows a dot/colon)
        if (/^[א-ת]+$/.test(cleanPart) && cleanPart.length <= 3) {
          let total = 0;
          for (let char of cleanPart) {
            if (gimatria[char]) total += gimatria[char];
          }
          return total > 0 ? total.toString() : part;
        }
        return part;
      }).join("");
    };

    // Deep clean the ref for URL usage
    const rawClean = (ref || "").trim().replace(/^[\/\s]+|[\/\s]+$/g, "");
    let cleanRef = sanitizeHebrewInSlug(rawClean);
    
    // Check if there are query params key-value in ref itself
    let queryParams = "context=1&commentary=0";
    if (cleanRef.includes("?")) {
      const parts = cleanRef.split("?");
      cleanRef = parts[0];
      const extraQuery = parts[1];
      if (extraQuery) {
        queryParams += "&" + extraQuery;
      }
    }

    // Broaden Rashi/Rashbam to section level to ensure context and show "full Rashi on page"
    const lowerRef = cleanRef.toLowerCase();
    if (lowerRef.includes("rashi") || lowerRef.includes("rashbam")) {
      // Talmud: Rashi on Shabbat 15a:1 OR Rashi_on_Shabbat.15a.1 -> Rashi on Shabbat 15a
      const talmudMatch = cleanRef.match(/^(.*?[._\s][0-9]+[ab])([:.\s_]+[0-9]+)*$/i);
      if (talmudMatch) {
        cleanRef = talmudMatch[1];
      } else {
        // Tanakh: Rashi on Genesis 1:1:1 -> Rashi on Genesis 1:1
        const parts = cleanRef.split(/[:.\s_]+/);
        if (parts.length > 4) {
           // Heuristic: Rashi on Book Chapter Verse Segment -> keep up to Verse
           // e.g. ["Rashi", "on", "Genesis", "1", "1", "1"] -> slice(0, 5) -> "Rashi on Genesis 1 1"
           cleanRef = parts.slice(0, 5).join(" ");
        }
      }
    }

    // Prepare primary variants
    const primaryRef = cleanRef.replace(/\s+/g, "_");

    setActiveSefariaRef(rawClean); // Show what user expects in UI
    setActiveSefariaQuote(quote);
    setSefariaLoading(true);
    setSefariaError(null);
    setSefariaData(null);

    const tryFetch = async (targetRef: string): Promise<any> => {
      // Normalize for Sefaria: spaces→underscores, colons→dots, collapse underscores,
      // ensure comma is always followed by exactly one underscore (Sefaria format)
      let normalized = targetRef.trim()
        .replace(/\s+/g, "_")
        .replace(/:/g, ".")
        .replace(/_+/g, "_")
        .replace(/,_*/g, ",_"); // ensure exactly one underscore after comma

      const apiKeyParam = currentUser?.personalSettings?.apiKey ? `&apiKey=${encodeURIComponent(currentUser.personalSettings.apiKey)}` : "";
      const url = `/ext/v1/load?ref=${encodeURIComponent(normalized)}&${queryParams}${apiKeyParam}`;
      const res = await fetch(url);
      
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        if (text.includes("safepage.etrog.net.il") || text.includes("site-blocked")) {
          throw new Error("BLOCK_DETECTED_SEFARIA");
        }
        throw new Error("Invalid response (HTML)");
      }

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Ref not found");
      }
      return data;
    };

    try {
      console.log("Fetching Sefaria source (Primary):", primaryRef);
      const data = await tryFetch(primaryRef);
      setSefariaData(data);
    } catch (err: any) {
      if (err.message === "BLOCK_DETECTED_SEFARIA") {
        setSefariaError("חיבור לספריא נחסם על ידי סינון האינטרנט שלך. יש לאשר את כתובת האפליקציה בסינון.");
        setSefariaLoading(false);
        return;
      }
      
      console.log("Variant 1 failed, trying Variant 2 (dots only, no comma)...");
      try {
        // Variant 2: Replace comma+underscore with dot (some texts use only dots)
        const variant2 = primaryRef.replace(/,_*/g, ".");
        const data = await tryFetch(variant2);
        setSefariaData(data);
      } catch (err2: any) {
        console.log("Variant 2 failed, trying Variant 3 (space instead of underscore)...");
        try {
          // Variant 3: Use spaces (Sefaria also accepts human-readable refs)
          const variant3 = primaryRef.replace(/_/g, " ").replace(/,\s*/g, ", ");
          const data = await tryFetch(variant3);
          setSefariaData(data);
        } catch (err3: any) {
          console.log("Variant 3 failed, trying Variant 4 (strip section number)...");
          try {
            // Variant 4: Try without the last section number (get the parent section)
            const parts = primaryRef.split(".");
            const variant4 = parts.length > 1 ? parts.slice(0, -1).join(".") : rawClean;
            const data = await tryFetch(variant4);
            setSefariaData(data);
          } catch (err4: any) {
            if (err4.message && err4.message.includes("complex")) {
              setSefariaError("המקור שביקשת הוא כללי מדי עבור ספר מורכב זה. נסו לבקש מיקום מדויק יותר (פרק/סימן).");
            } else {
              setSefariaError(`המקור לא נמצא. ייתכן שהפורמט שונה בספריא — נסה ללחוץ שנית או לשנות את הניסוח.`);
            }
          }
        }
      }
    } finally {
      setSefariaLoading(false);
    }
  }, []);

  // Cycle through generation status messages
  useEffect(() => {
    if (!isGenerating) {
      setGenerationStatus("מנסח תשובה...");
      return;
    }

    const textStatuses = [
      "מנסח תשובה ראשונית...",
      "מאתר מראי מקומות בספריא...",
      "מאמת ציטוטים ודיוקים...",
      "סורק את גוגל לאימות עובדות...",
      "עורך הגהה תורנית סופית...",
      "מלטש ניסוחים..."
    ];

    const imageStatuses = [
      "מאתר מקורות ויזואליים בגוגל...",
      "בודק דיוק היסטורי של המושג...",
      "מוודא עמידה בחוקי הציור...",
      "מתכנן את הרכב התמונה...",
      "מכין את כלי הציור...",
      "יוצר את המחשה התמונה...",
      "מלטש פרטים אחרונים..."
    ];

    const statuses = isGeneratingImage ? imageStatuses : textStatuses;

    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % statuses.length;
      setGenerationStatus(statuses[i]);
    }, 2800);

    return () => clearInterval(interval);
  }, [isGenerating, isGeneratingImage]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sessions are loaded from Supabase during login — no localStorage fallback needed

  const saveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // שמירה עם debounce — לעדכונים שגרתיים (כותרות, wasTyped)
  const saveToStorage = (updatedList: ChatSession[]) => {
    if (!currentUser) return;
    if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
    saveDebounceRef.current = setTimeout(() => {
      const cleaned = updatedList.map(s => ({
        ...s,
        messages: s.messages
          .filter(m => m.id !== "bot-temp-loader" && !m.isStreaming)
          .map(m => ({ ...m, isStreaming: false, wasTyped: true }))
      }));
      syncUserToSupabase(currentUser, cleaned, totalCostUsdRef.current);
    }, 400);
  };

  // שמירה מיידית — לפעולות קריטיות: תשובת AI, מחיקה, שגיאה
  const saveToStorageNow = (updatedList: ChatSession[]) => {
    if (!currentUser) return;
    if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
    const cleaned = updatedList.map(s => ({
      ...s,
      messages: s.messages
        .filter(m => m.id !== "bot-temp-loader" && !m.isStreaming)
        .map(m => ({ ...m, isStreaming: false, wasTyped: true }))
    }));
    syncUserToSupabase(currentUser, cleaned, totalCostUsdRef.current);
  };

  // Auto-scroll on content updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sessions, activeSessionId, isGenerating]);

  // Retrieve active session
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  // New Chat session initialization - now just clears active session focus
  const handleNewSession = () => {
    setActiveSessionId(null);
    setGlobalError(null);
    setInputValue("");
    setPendingAttachments([]);
    setQuotedText(null);
  };

  // Selection of existing chat
  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    setGlobalError(null);
  };

  const handleGenerateImage = async (prompt: string) => {
    if (!prompt.trim() || isGenerating || isGeneratingRef.current) return;
    isGeneratingRef.current = true;

    if (!currentUser?.personalSettings?.apiKey) {
      const timestamp = new Date().toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
      });

      let currentSession = activeSession;
      if (!currentSession) {
        currentSession = {
          id: Math.random().toString(36).substring(2, 9),
          title: "חסר מפתח API",
          messages: [],
          createdAt: new Date().toISOString(),
          isNew: true
        };
        setActiveSessionId(currentSession.id);
      }

      const userMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "user",
        text: prompt,
        timestamp,
      };

      const errorBotMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: "חסר מפתח תקין - אנא הזינו בהגדרות תחת 'הגדרת ספרא AI מותאם אישית' את מפתח ה-API שלכם.",
        timestamp,
        wasTyped: false
      };

      setSessions(prev => {
        const sessionExists = prev.some(s => s.id === currentSession!.id);
        if (!sessionExists) {
          return [{ ...currentSession!, messages: [userMsg, errorBotMsg] }, ...prev];
        }
        return prev.map(s => s.id === currentSession!.id ? { ...s, messages: [...s.messages, userMsg, errorBotMsg] } : s);
      });
      setInputValue("");
      setPendingAttachments([]);
      isGeneratingRef.current = false;
      return;
    }

    setGlobalError(null);
    setIsGenerating(true);
    setIsGeneratingImage(true);
    setGenerationStatus("עורך מחקר ויזואלי...");
    setPendingAttachments([]);

    const startMs = Date.now();

    const timestamp = new Date().toLocaleTimeString("he-IL", {
      hour: "2-digit",
      minute: "2-digit",
    });

    let currentSession = activeSession;
    if (!currentSession) {
      currentSession = {
        id: Math.random().toString(36).substring(2, 9),
        title: "יצירת תמונה",
        messages: [],
        createdAt: new Date().toISOString(),
        isNew: true
      };
      setSessions([currentSession, ...sessions]);
      setActiveSessionId(currentSession.id);
    }

    const imageKeywords = ["צייר", "תצייר", "צרי לי", "אייר", "תאייר", "צור תמונה", "תייצר תמונה", "תמונה של", "איור של", "ציור של", "מפה של", "תמונה הממחישה", "תמונה המדגימה"];
    const hasKeyword = imageKeywords.some(k => prompt.toLowerCase().includes(k));

    const userMsg: Message = {
      id: Math.random().toString(36).substring(2, 9),
      role: "user",
      text: hasKeyword ? prompt : `צור תמונה של: ${prompt}`,
      timestamp
    };

    const tempBotMsg: Message = {
      id: "bot-temp-loader",
      role: "model",
      text: "",
      timestamp,
      isStreaming: true,
    };

    const updatedMessages = [...currentSession.messages, userMsg, tempBotMsg];
    setSessions(prev => {
      const u = prev.map(s => s.id === currentSession!.id ? { ...s, messages: updatedMessages } : s);
      saveToStorage(u);
      return u;
    });

    // After 2 seconds, change status to "creating image"
    const statusTimeout = setTimeout(() => {
      setGenerationStatus("יוצר את התמונה...");
    }, 4500);

    abortControllerRef.current = new AbortController();

    try {
      const resp = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortControllerRef.current?.signal,
        body: JSON.stringify({ prompt, apiKey: currentUser?.personalSettings?.apiKey })
      });

      if (!resp.ok) {
        const errData = await resp.json();
        throw new Error(errData.error || "שגיאה ביצירת התמונה");
      }

      const data = await resp.json();
      const genTimeMs = Date.now() - startMs;
      
      if (abortControllerRef.current?.signal.aborted) return;
      if (data.usage) {
        setTotalCostUsd(prev => prev + (data.usage.costUsd || 0));
      }

      const finishedBotMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: data.explanation,
        timestamp: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
        attachment: {
          type: "image",
          url: data.image,
          name: "תמונה שנוצרה"
        },
        wasTyped: false,
        generationTimeMs: genTimeMs,
        usage: data.usage
      };

      setSessions(prev => {
        const u = prev.map(s => {
          if (s.id === currentSession!.id) {
            const list = s.messages.filter(m => m.id !== "bot-temp-loader");
            return { ...s, messages: [...list, finishedBotMsg] };
          }
          return s;
        });
        saveToStorageNow(u);
        return u;
      });

    } catch (err: any) {
      if (err.name === 'AbortError') return;
      console.error("Image generation failed:", err);
      const errorMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: `אירעה שגיאה ביצירת התמונה: ${err.message}`,
        timestamp: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
        error: true
      };
      setSessions(prev => {
        const u = prev.map(s => {
          if (s.id === currentSession!.id) {
            const list = s.messages.filter(m => m.id !== "bot-temp-loader");
            return { ...s, messages: [...list, errorMsg] };
          }
          return s;
        });
        saveToStorage(u);
        return u;
      });
    } finally {
      clearTimeout(statusTimeout);
      setIsGenerating(false);
      isGeneratingRef.current = false;
      setIsGeneratingImage(false);
      setSelectedExtra(null);
    }
  };

  // Delete individual chat session — שמירה מיידית כדי שלא תידרס
  const handleDeleteSession = (id: string) => {
    const updated = sessions.filter((s) => s.id !== id);
    setSessions(updated);
    saveToStorageNow(updated);

    if (activeSessionId === id) {
      if (updated.length > 0) {
        setActiveSessionId(updated[0].id);
      } else {
        setActiveSessionId(null);
      }
    }
  };

  // Reset all chats
  const handleClearAll = async () => {
    if (!currentUser) return;
    if (window.confirm("האם אתה בטוח שברצונך למחוק את כל היסטוריית השיחות? פעולה זו אינה ניתנת לביטול.")) {
      if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
      setSessions([]);
      setActiveSessionId(null);
      await syncUserToSupabase(currentUser, [], totalCostUsdRef.current);
      setGlobalError(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setPendingAttachments(prev => [...prev, {
          type: file.type.startsWith("video/") ? "video" : (file.type.startsWith("image/") ? "image" : "file"),
          url: "",
          name: file.name,
          data: base64,
          mimeType: file.type
        }]);
      };
      reader.readAsDataURL(file);
    }
    setPlusMenuOpen(false);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(",")[1];
            setPendingAttachments(prev => [...prev, {
              type: "image",
              url: "",
              name: `תמונה_${new Date().getTime()}.png`,
              data: base64,
              mimeType: file.type
            }]);
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
      isGeneratingRef.current = false;

      if (activeSession) {
        const stoppedMsg: Message = {
          id: Math.random().toString(36).substring(2, 9),
          role: "model",
          text: "הפסקת את יצירת התשובה הזו.",
          timestamp: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
          error: false
        };

        const updatedSessions = sessions.map(s => {
          if (s.id === activeSessionId) {
            const filtered = s.messages.filter(m => m.id !== "bot-temp-loader");
            return { ...s, messages: [...filtered, stoppedMsg] };
          }
          return s;
        });
        setSessions(updatedSessions);
        saveToStorageNow(updatedSessions);
      }
      abortControllerRef.current = null;
    }
  };

  const handleYoutubePrompt = () => {
    const link = window.prompt("הדבק כאן קישור ליוטיוב:");
    if (link && (link.includes("youtube.com") || link.includes("youtu.be"))) {
      setPendingAttachments(prev => [...prev, {
        type: "youtube",
        url: link,
        name: "סרטון יוטיוב"
      }]);
    }
    setPlusMenuOpen(false);
  };

  // Handle model change selection - Removed model selection as requested
  const handleAnswerStyleChange = (style: 'short' | 'neutral' | 'detailed') => {
    setAnswerStyle(style);
    setModelDropdownOpen(false);
  };

  const handleVersionChange = (messageId: string, index: number) => {
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => {
              if (m.id === messageId && m.versions && m.versions[index]) {
                const version = m.versions[index];
                return {
                  ...m,
                  activeVersionIndex: index,
                  text: version.text,
                  groundingMetadata: version.groundingMetadata,
                  timestamp: version.timestamp
                };
              }
              return m;
            })
          };
        }
        return s;
      });
      saveToStorage(updated);
      return updated;
    });
  };

  // Submitting question to full-stack Express API
  const handleSendMessage = async (textToSend: string = inputValue, regenerateId?: string) => {
    if (isGeneratingRef.current) return;
    
    const cleanText = textToSend.trim();
    if ((!cleanText && pendingAttachments.length === 0) || isGenerating) return;

    isGeneratingRef.current = true;
    const isRegenerating = !!regenerateId;
    
    // Check for API key first
    if (!currentUser?.personalSettings?.apiKey) {
      const timestamp = new Date().toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
      });

      let currentSession = activeSession;
      if (!currentSession) {
        currentSession = {
          id: Math.random().toString(36).substring(2, 9),
          title: "חסר מפתח API",
          messages: [],
          createdAt: new Date().toISOString(),
          isNew: true
        };
        setActiveSessionId(currentSession.id);
      }

      const userMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "user",
        text: cleanText,
        timestamp,
      };

      const errorBotMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: "חסר מפתח תקין - אנא הזינו בהגדרות תחת 'הגדרת ספרא AI מותאם אישית' את מפתח ה-API שלכם.",
        timestamp,
        wasTyped: false
      };

      setSessions(prev => {
        const sessionExists = prev.some(s => s.id === currentSession!.id);
        if (!sessionExists) {
          return [{ ...currentSession!, messages: [userMsg, errorBotMsg] }, ...prev];
        }
        return prev.map(s => s.id === currentSession!.id ? { ...s, messages: [...s.messages, userMsg, errorBotMsg] } : s);
      });
      setInputValue("");
      setPendingAttachments([]);
      isGeneratingRef.current = false;
      return;
    }

    // Automatic Image Generation Detection
    const imageKeywords = ["צייר", "תצייר", "צרי לי", "אייר", "תאייר", "צור תמונה", "תייצר תמונה", "תמונה של", "איור של", "ציור של", "מפה של", "תמונה הממחישה", "תמונה המדגימה"];
    const lowercaseText = cleanText.toLowerCase();
    const isAskingForImage = imageKeywords.some(keyword => lowercaseText.includes(keyword));
    
    // Safety check: if it mentions searching for sources specifically, don't auto-image
    const isSearchingSources = ["מקור", "ספר", "מביא", "איפה כתוב", "מה המקור"].some(k => lowercaseText.includes(k));

    if ((isAskingForImage || selectedExtra === "תמונות") && !isSearchingSources && pendingAttachments.length === 0) {
      setInputValue("");
      setPendingAttachments([]);
      setSelectedExtra(null); // Clear mode after sending
      isGeneratingRef.current = false;
      handleGenerateImage(cleanText);
      return;
    }

    setGlobalError(null);
    setIsGenerating(true);
    setInputValue("");
    const attachmentsToSubmit = [...pendingAttachments];
    setPendingAttachments([]);

    const startMs = Date.now();
    let currentSession = activeSession;
    let fallbackSessionsList = [...sessions];

    abortControllerRef.current = new AbortController();

    try {
      // Recreate active session if somehow deleted or starting new
      if (!currentSession) {
        currentSession = {
          id: Math.random().toString(36).substring(2, 9),
          title: "ביצירת כותרת...",
          messages: [],
          createdAt: new Date().toISOString(),
          isNew: true
        };
        fallbackSessionsList = [currentSession, ...fallbackSessionsList];
        // Note: we don't call setSessions yet, we'll do it below with messages
        setActiveSessionId(currentSession.id);
      }

      const timestamp = new Date().toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
      });

      // Use quote context if available
      const finalMessageText = quotedText 
        ? `אנא ענה על שאלתי בהתייחס לקטע הבא שסימנתי מהצ'אט: "${quotedText}"\n\n${cleanText}`
        : cleanText;

      const userMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "user",
        text: cleanText,
        timestamp,
        attachment: attachmentsToSubmit[0] || undefined, 
        attachments: attachmentsToSubmit,
        quoteContext: quotedText || undefined
      };

      const tempBotMsg: Message = {
        id: "bot-temp-loader",
        role: "model",
        text: "",
        timestamp,
        isStreaming: true,
      };

      let updatedMessages: Message[];
      if (isRegenerating) {
        updatedMessages = currentSession.messages.map(m => {
          if (m.id === regenerateId) {
            // Before clearing, make sure we have the latest text in versions if not already there
            const currentVersion = { text: m.text, groundingMetadata: m.groundingMetadata, timestamp: m.timestamp };
            const versions = m.versions || [currentVersion];
            return { 
              ...m, 
              isStreaming: true, 
              text: "", 
              groundingMetadata: undefined,
              versions,
              activeVersionIndex: versions.length - 1
            };
          }
          return m;
        });
      } else {
        updatedMessages = [...currentSession.messages, userMsg, tempBotMsg];
      }

      let isFirstMessage = currentSession.messages.length === 0;

      const finalSessions = fallbackSessionsList.map((s) => {
        if (s.id === currentSession!.id) {
          return {
            ...s,
            messages: updatedMessages,
          };
        }
        return s;
      });

      setSessions(finalSessions);
      // לא שומרים כאן — finalSessions עדיין מכיל טעינה בלי תשובת AI
      setQuotedText(null); // Reset after sending

    // Generate title concurrently if it is the first message and title hasn't been set
    if (isFirstMessage && currentSession.title === "ביצירת כותרת...") {
      fetch("/ext/v1/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: cleanText,
          apiKey: currentUser?.personalSettings?.apiKey
        })
      })
      .then(async res => {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
           return res.json();
        } else {
           const text = await res.text();
           if (text.includes("safepage.etrog.net.il") || text.includes("site-blocked")) {
             throw new Error("BLOCK_DETECTED");
           }
           throw new Error("Invalid response format");
        }
      })
      .then(data => {
        if (data.title) {
          if (data.usage) {
            setTotalCostUsd(prev => prev + (data.usage.costUsd || 0));
          }
          setSessions(prev => {
            const updated = prev.map(s => (s.id === currentSession!.id && s.title === "ביצירת כותרת...") ? { ...s, title: data.title, isNew: true } : s);
            saveToStorage(updated);
            return updated;
          });
          
          // Mark as not new after 5 seconds to ensure it typed at least once
          setTimeout(() => {
            setSessions(prev => {
              const u = prev.map(s => s.id === currentSession!.id ? { ...s, isNew: false } : s);
              saveToStorage(u);
              return u;
            });
          }, 5000);
        }
      })
      .catch(err => {
        if (err.message === "BLOCK_DETECTED") {
          console.warn("Title generation blocked by filtering service.");
          setSessions(prev => {
            const updated = prev.map(s => (s.id === currentSession!.id && s.title === "ביצירת כותרת...") ? { ...s, title: "שיחה חדשה (נחסם)" } : s);
            saveToStorage(updated);
            return updated;
          });
        } else {
          console.error("Failed to generate title", err);
          setSessions(prev => {
            const updated = prev.map(s => (s.id === currentSession!.id && s.title === "ביצירת כותרת...") ? { ...s, title: "שיחה חדשה" } : s);
            saveToStorage(updated);
            return updated;
          });
        }
      });
    }

    const maxRetries = 2;
    let retryCount = 0;
    let response: Response | null = null;

    while (retryCount <= maxRetries) {
      if (abortControllerRef.current?.signal.aborted) return;
      try {
        response = await fetch("/ext/v1/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortControllerRef.current?.signal,
          body: JSON.stringify({
            message: finalMessageText,
            history: currentSession.messages,
            model: 'gemini-3.5-flash',
            answerStyle: answerStyle,
            attachments: userMsg.attachments,
            personalSettings: currentUser?.personalSettings
          }),
        });

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await response.json();

          if (!response.ok) {
            const customErr: any = new Error(data.message || data.error || "Failed to generate text response.");
            customErr.status = data.status || response.status;
            throw customErr;
          }

          const genTimeMs = Date.now() - startMs;
          
          if (abortControllerRef.current?.signal.aborted) return;

          if (data.usage) {
            setTotalCostUsd(prev => prev + (data.usage.costUsd || 0));
          }

          const finishedBotMsg: Message = {
            id: isRegenerating ? regenerateId : Math.random().toString(36).substring(2, 9),
            role: "model",
            text: data.text,
            timestamp: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
            groundingMetadata: data.groundingMetadata,
            wasTyped: false,
            generationTimeMs: genTimeMs,
            usage: data.usage
          };

          setSessions(prev => {
            const u = prev.map(s => {
              if (s.id === currentSession!.id) {
                if (isRegenerating) {
                  return {
                    ...s,
                    messages: s.messages.map(m => m.id === regenerateId ? {
                      ...finishedBotMsg,
                      versions: [...(m.versions || []), { text: data.text, groundingMetadata: data.groundingMetadata, timestamp: finishedBotMsg.timestamp, usage: data.usage }],
                      activeVersionIndex: (m.versions?.length || 0)
                    } : m)
                  };
                } else {
                  const filtered = s.messages.filter(m => m.id !== "bot-temp-loader");
                  return { ...s, messages: [...filtered, finishedBotMsg] };
                }
              }
              return s;
            });
            saveToStorageNow(u);
            return u;
          });

          // Notify user that response is ready
          if (typeof window !== "undefined") {
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const oscillator = audioCtx.createOscillator();
              const gainNode = audioCtx.createGain();
              oscillator.connect(gainNode);
              gainNode.connect(audioCtx.destination);
              oscillator.type = 'sine';
              oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
              gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
              gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.05);
              gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
              oscillator.start();
              oscillator.stop(audioCtx.currentTime + 0.3);
            } catch(e) {}

            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("ספרא - תשובה מוכנה", { 
                body: data.text ? (data.text.length > 80 ? data.text.substring(0, 80) + "..." : data.text) : "ה-AI סיים לענות על השאלה שלך.",
                icon: "https://i.ibb.co/fGk1LzNw/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png"
              });
            }
          }

          return; // Success - return early from handleSend
        } else {
          const textResponse = await response.text();
          if (textResponse.includes("Starting Server") || textResponse.includes("Vite + React")) {
            console.warn(`Server starting up, retrying... (${retryCount + 1}/${maxRetries})`);
            retryCount++;
            if (retryCount <= maxRetries) {
              await new Promise(resolve => setTimeout(resolve, 5000)); // wait 5s before retry
              continue;
            }
          }
          
          console.error("Non-JSON API Chat Response:", textResponse.slice(0, 400));
          let customErrorMessage = `תגובת שרת לא תקינה (${response.status}). ייתכן שמפתח ה-API של Gemini חסר, שהמודל אינו זמין זמנית, או שהשרת עדיין באתחול. נסה שנית בעוד מספר שניות.`;
          
          if (textResponse.includes("safepage.etrog.net.il") || textResponse.includes("site-blocked") || textResponse.includes("access-denied") || textResponse.includes("content-filter")) {
            customErrorMessage = `**חיבור נחסם על ידי סינון אינטרנט (אתרוג / נתיב / רימון)**

האפליקציה אינה יכולה לתקשר עם השרת כי ספק הסינון חוסם את הכתובת.

**כדי לפתור:**
יש לפנות לספק הסינון שלך ולבקש לאשר את הדומיין של האפליקציה (כתובת ה-URL המופיעה בדפדפן).
לאחר האישור — רענן את הדף ונסה שוב.`;
          } else if (textResponse.includes("Starting Server") || textResponse.includes("Vite + React")) {
            customErrorMessage = `השרת נמצא בתהליך אתחול (Starting Server). המתן כ-30 שניות לסיום הבנייה ונסה שוב.`;
          }
          throw new Error(customErrorMessage);
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        if (retryCount > maxRetries) throw err;
        // If it's a network error (not Starting Server HTML), we might want to retry too
        console.error("Fetch error, retrying...", err);
        retryCount++;
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }

    if (!response) throw new Error("לא התקבלה תגובה מהשרת.");
  } catch (err: any) {
      if (err.name === 'AbortError') return;
      console.error(err);
      
      const isQuota = err.status === "quota_exceeded" || err.status === 429 || err.message?.includes("RESOURCE_EXHAUSTED") || err.message?.includes("quota") || err.message?.includes("429") || err.message?.includes("limit");
      const isTimeout = err.status === 504 || err.status === "timeout" || err.message?.includes("DEADLINE_EXCEEDED") || err.message?.includes("timeout");

      let errorText = `אירעה שגיאה בחיבור ל-Gemini API: ${err.message || "שגיאה לא ידועה"}. אנא ודא שמפתח ה-API שלך מוגדר כראוי ב-Secrets.`;

      if (isQuota) {
        errorText = `⚠️ **שגיאת מכסת שימוש של Gemini API (שגיאה 429)**:

חרוגת ממכסת הבקשות הפעילה עבור מפתח ה-API הנוכחי שלך. מודלים מתקדמים מסוג Pro (כמו **Gemini 3.1 Pro**) דורשים הגדרת הסדר תשלום ב-Google AI Studio.

**כיצד להמשיך ברגע זה?**
1. **החלפה מיידית ל-Gemini 3.5 Flash:** שנה את המנוע בסרגל הצידי או בתיבת הקלט ל-**"3.5 Flash"**. הוא תומך לחלוטין בחיפוש וביסוס מידע, מהיר במיוחד ופועל מיד ללא חסימות.
2. **הסדרת כרטיס חיוב ב-Google AI Studio:** יש להגדיר כרטיס אשראי במסוף ה-API על מנת לקבל מכסות גבוהות יותר לשימוש במודלי Pro הנוכחיים.`;
      } else if (isTimeout) {
        errorText = `⏳ **זמן ההמתנה הסתיים (שגיאה 504)**:

נראה שה-AI מנסה לבצע מחקר מעמיק ומקיף במיוחד, וחלף זמן רב מדי מבלי שהתקבלה תשובה מלאה שסופקה למערכת.

**מה אפשר לעשות?**
1. **נסה לשנות את סגנון התשובה:** אם בחרת בסגנון "ארוכה ומעמיקה", נסה לעבור לסגנון **"בינונית"** או **"קצרה"** כדי לקבל תשובה מהירה יותר.
2. **שאלה ממוקדת יותר:** נסה למקד את השאלה למקור ספציפי או נושא מצומצם יותר.
3. **נסה שוב בעוד רגע:** ייתכן שיש עומס זמני בשרתי גוגל העולמיים.`;
      }

      const errorMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: errorText,
        timestamp: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }),
        error: true,
      };

      setSessions(prev => {
        const failedSessions = prev.map((s) => {
          if (s.id === currentSession!.id) {
            if (isRegenerating) {
              return {
                ...s,
                messages: s.messages.map(m => m.id === regenerateId ? { ...m, isStreaming: false } : m)
              };
            }
            const finishedList = s.messages.filter((m) => m.id !== "bot-temp-loader");
            return {
              ...s,
              messages: [...finishedList, errorMsg],
            };
          }
          return s;
        });
        saveToStorageNow(failedSessions);
        return failedSessions;
      });
      setGlobalError(err.message);
    } finally {
      setIsGenerating(false);
      isGeneratingRef.current = false;
    }
  };

  const isEmpty = !activeSession || activeSession.messages.length === 0;

  const handleSefariaChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sefariaChatInput.trim() || isSefariaChatLoading) return;

    const userMsg = sefariaChatInput;
    setSefariaChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setSefariaChatInput("");
    setIsSefariaChatLoading(true);

    const controller = new AbortController();
    sefariaAbortRef.current = controller;

    try {
      const flattenSefariaText = (text: any): string[] => {
        if (!text) return [];
        if (typeof text === 'string') return [text];
        if (Array.isArray(text)) return text.flatMap(item => flattenSefariaText(item));
        return [];
      };
      
      const fullHebrewText = flattenSefariaText(sefariaData?.he).join("\n");
      
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: userMsg,
          sourceRef: activeSefariaRef,
          sourceContent: fullHebrewText,
          isGemara: sefariaData?.categories && isGemara(sefariaData.categories),
          history: sefariaChatMessages.map(m => ({ role: m.role, content: m.content })),
          model: "gemini-3.5-flash",
          apiKey: currentUser?.personalSettings?.apiKey
        }),
      });
      if (!response.ok) throw new Error("Failed to get explanation");
      const data = await response.json();
      setSefariaChatMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setSefariaChatMessages(prev => [...prev, { role: 'assistant', content: "מצטער, חלה שגיאה בניסיון להסביר את המקור." }]);
    } finally {
      setIsSefariaChatLoading(false);
      sefariaAbortRef.current = null;
    }
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setSelectionTooltip({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
        text: selection.toString().trim()
      });
    } else {
      setSelectionTooltip(null);
    }
  };

  const handleMessageTyped = useCallback((msgId: string) => {
    setSessions(prev => {
      let changed = false;
      const next = prev.map(s => {
        const msgIdx = s.messages.findIndex(m => m.id === msgId);
        if (msgIdx !== -1 && !s.messages[msgIdx].wasTyped) {
          changed = true;
          const newMsgs = [...s.messages];
          newMsgs[msgIdx] = { ...newMsgs[msgIdx], wasTyped: true };
          return { ...s, messages: newMsgs };
        }
        return s;
      });
      if (changed) {
        // Use setTimeout to call saveToStorage after state update completes
        setTimeout(() => saveToStorage(next), 0);
        return next;
      }
      return prev;
    });
  }, [currentUser]);

  const handleAskSefra = () => {
    if (selectionTooltip) {
      setSefariaChatInput(`מה הפירוש של: "${selectionTooltip.text}"?`);
      setSelectionTooltip(null);
    }
  };

  const renderSearchBar = () => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSendMessage(inputValue);
      }}
      className="relative flex flex-col items-stretch bg-white border border-slate-200 rounded-[32px] shadow-sm hover:shadow-md focus-within:shadow-md transition-all duration-300 px-2 pt-2 pb-2"
    >
      <div className="flex flex-col flex-1 min-w-0">
        {/* Pending Attachments Preview - Styled in a row at the top-right */}
        <AnimatePresence>
          {pendingAttachments.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-row-reverse flex-wrap gap-3 mb-2 p-3 pb-0"
            >
              {pendingAttachments.map((att, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative group w-28 h-28 rounded-2xl overflow-hidden border border-slate-100 shadow-xs bg-white shrink-0"
                >
                  {att.type === 'image' && att.data ? (
                     <img 
                       src={`data:${att.mimeType};base64,${att.data}`} 
                       className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                     />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-50">
                      {att.type === 'youtube' ? <Youtube className="w-8 h-8 text-red-500" /> : <Video className="w-8 h-8 text-slate-400" />}
                    </div>
                  )}
                  
                  {/* Hover Overlay for removal */}
                  <button 
                    type="button"
                    onClick={() => setPendingAttachments(prev => prev.filter((_, i) => i !== idx))}
                    className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                  >
                    <div className="bg-white/90 p-1.5 rounded-full text-red-500 shadow-md transform translate-y-1 group-hover:translate-y-0 transition-transform">
                      <X className="w-4 h-4" />
                    </div>
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tag for selected mode (e.g. Image Generation) */}
        <AnimatePresence>
          {selectedExtra && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-full text-xs font-bold w-fit mx-4 mb-2 border border-slate-200"
            >
              <div className="flex items-center gap-1.5">
                {selectedExtra === "תמונות" && <Globe className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{selectedExtra}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExtra(null)}
                className="hover:text-red-500 transition-colors p-0.5 rounded-full hover:bg-white flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Text area for input */}
        <div className="px-4">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(inputValue);
              }
            }}
            disabled={isGenerating}
            placeholder={isGenerating ? "ספרא כותבת כעת..." : (selectedExtra === "תמונות" ? "כאן מתארים את התמונה..." : (pendingAttachments.length > 0 ? "הוסף תיאור לתמונה..." : "יש לך שאלה לספרא?"))}
            className="w-full py-4 bg-transparent outline-none text-[17px] font-medium text-slate-800 placeholder-slate-400 resize-none max-h-48 min-h-[52px] font-sans text-right"
            dir="rtl"
            rows={1}
          />
        </div>
      </div>

      {/* Bottom Action Row */}
      <div className="flex items-center justify-between px-2 pt-1 pb-1">
        {/* Right side: Plus button */}
        <div className="relative">
          <Tooltip text="אפשרויות נוספות">
            <button
              type="button"
              onClick={() => setPlusMenuOpen(!plusMenuOpen)}
              className="p-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-all cursor-pointer"
            >
            <Plus className={`w-6 h-6 transition-transform duration-300 ${plusMenuOpen ? 'rotate-45 text-slate-900' : 'text-slate-500'}`} />
          </button>
        </Tooltip>

        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          multiple 
          onChange={handleFileUpload} 
          accept="image/*,video/*,application/pdf,.doc,.docx,.txt"
        />

        <AnimatePresence>
            {plusMenuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: -10 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                className="absolute bottom-full right-0 z-50 mb-2 w-56 bg-white border border-slate-200 rounded-2xl p-2 font-sans shadow-lg"
              >
                <Tooltip text="המחשה ויזואלית ועריכה" position="left">
                  <button
                    type="button"
                    onClick={() => { setSelectedExtra("תמונות"); setPlusMenuOpen(false); }}
                    className="w-full text-right px-4 py-2.5 hover:bg-slate-50 rounded-xl text-[13.5px] font-bold text-slate-700 transition flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                    <span>תמונות</span>
                  </button>
                </Tooltip>

                <Tooltip text="הוספת תמונה, קובץ או PDF" position="left">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-right px-4 py-2.5 hover:bg-slate-50 rounded-xl text-[13.5px] font-bold text-slate-700 transition flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span>העלאת קבצים</span>
                  </button>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Left side: Microphones, answer style switcher, & Submit Send Trigger */}
        <div className="flex items-center gap-1">
          <div className="relative">
            <Tooltip text="בחר את סגנון התשובה">
              <button
                type="button"
                onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-2 text-slate-500 hover:text-slate-900 transition-all font-sans font-bold text-[14px] rounded-lg hover:bg-black/5"
              >
                <ChevronDown className="w-3.5 h-3.5 opacity-40" />
                <span>
                  {answerStyle === "short" ? "קצרה" : (answerStyle === "detailed" ? "ארוכה" : "בינונית")}
                </span>
              </button>
            </Tooltip>

            <AnimatePresence>
              {modelDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: -10, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-full left-0 z-50 mb-2 w-52 bg-white border border-slate-200 rounded-2xl p-2.5 font-sans shadow-lg"
                >
                  <div className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase px-2">סגנון תשובה</div>
                  <button
                    type="button"
                    onClick={() => handleAnswerStyleChange("short")}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-bold transition flex flex-col gap-0.5 ${
                      answerStyle === "short"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>תשובה קצרה</span>
                    <span className="text-[10px] font-medium text-slate-400">מהיר, תמציתי וממוקד</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAnswerStyleChange("neutral")}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-bold transition flex flex-col gap-0.5 mt-1 ${
                      answerStyle === "neutral"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>תשובה בינונית</span>
                    <span className="text-[10px] font-medium text-slate-400">פירוט רגיל ומקיף בלוויית מקורות</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAnswerStyleChange("detailed")}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-bold transition flex flex-col gap-0.5 mt-1 ${
                      answerStyle === "detailed"
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>תשובה ארוכה ומעמיקה</span>
                    <span className="text-[10px] font-medium text-slate-400">דיון לעומק, מפלפל, עם עושר מקורות וניתוח</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Tooltip text="הקלטת קול (מדמה)">
            <button
              type="button"
              className="p-2.5 text-slate-500 hover:text-slate-800 rounded-full transition-all hover:bg-slate-100"
            >
              <Mic className="w-5 h-5" />
            </button>
          </Tooltip>

          <Tooltip text={isGenerating ? "עצור יצירה" : "שלח שאלה"}>
            <button
              type={isGenerating ? "button" : "submit"}
              disabled={!isGenerating && !inputValue.trim() && pendingAttachments.length === 0}
              onClick={isGenerating ? handleStopGeneration : undefined}
              className={`p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer shadow-sm ${
                (inputValue.trim() === "" && pendingAttachments.length === 0) && !isGenerating
                  ? "bg-slate-100 text-slate-300 shadow-none"
                  : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95"
              }`}
            >
              {isGenerating ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ArrowUp className="w-5 h-5 stroke-[3]" />
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    </form>
  );

  if (!currentUser) {
    return (
      <div className="flex flex-col min-h-screen w-full items-center justify-center bg-[#f0f4f9] text-slate-800 font-sans p-4" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-8 sm:p-10 rounded-[32px] shadow-[0_8px_40px_rgb(0,0,0,0.06)] border border-slate-100 max-w-md w-full my-8"
        >
          <div className="flex flex-col items-center mb-8">
            <img 
              src="https://i.ibb.co/MrQ7rVW/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png" 
              alt="Sefra AI" 
              className="h-[151px] object-contain mb-[-7px] ml-0"
              referrerPolicy="no-referrer"
            />
            <h1 className="text-2xl font-bold text-slate-900">{isLoginMode ? "התחברות לספרא AI" : "הרשמה לספרא AI"}</h1>
            <p className="text-slate-500 text-sm mt-2 text-center">
              {isLoginMode ? "הזן את הפרטים שלך כדי לגשת למנוע הבינה המלאכותית התורנית." : "צור חשבון חדש כדי לגשת למנוע הבינה המלאכותית התורנית."}
            </p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            {authError && (
              <div className={`text-sm rounded-xl px-4 py-3 font-medium text-center ${
                authError.startsWith("✅")
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-600 border border-red-200"
              }`}>
                {authError}
              </div>
            )}
            {!isLoginMode && (
              <div>
                <label className="block text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">שם מלא</label>
                <input 
                  type="text" 
                  required={!isLoginMode}
                  value={authForm.name}
                  onChange={e => setAuthForm(prev => ({...prev, name: e.target.value}))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                  placeholder="הכנס שם מלא"
                />
              </div>
            )}
            
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">שם משתמש</label>
              <input 
                type="text" 
                required
                value={authForm.username}
                onChange={e => setAuthForm(prev => ({...prev, username: e.target.value}))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                placeholder="הכנס שם משתמש"
                dir="ltr"
              />
            </div>

            {!isLoginMode && (
              <>
                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">אימייל</label>
                  <input 
                    type="email" 
                    required={!isLoginMode}
                    value={authForm.email}
                    onChange={e => setAuthForm(prev => ({...prev, email: e.target.value}))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                    placeholder="example@gmail.com"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">מספר טלפון</label>
                  <input 
                    type="tel" 
                    required={!isLoginMode}
                    value={authForm.phone}
                    onChange={e => setAuthForm(prev => ({...prev, phone: e.target.value}))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                    placeholder="050-0000000"
                    dir="ltr"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">סיסמה</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  name="password"
                  id="password"
                  autoComplete={isLoginMode ? "current-password" : "new-password"}
                  required
                  value={authForm.password}
                  onChange={e => setAuthForm(prev => ({...prev, password: e.target.value}))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-medium pr-10"
                  placeholder="••••••••"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            
            <button 
              type="submit"
              disabled={isAuthLoading}
              className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-md hover:shadow-lg mt-6 flex justify-center items-center ${isAuthLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isAuthLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : (isLoginMode ? "התחבר למערכת" : "הרשם למערכת")}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLoginMode(!isLoginMode)}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium font-sans"
            >
              {isLoginMode ? "אין לך חשבון? הירשם עכשיו" : "כבר יש לך חשבון? התחבר עכשיו"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white text-slate-800 overflow-hidden font-sans text-[16px]" dir="rtl">
      {/* Dynamic sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        onClearAll={handleClearAll}
        isOpen={sidebarOpen}
        isLoadingSessions={loadingSessions}
        onClose={() => setSidebarOpen(!sidebarOpen)}
        onOpenPersonalSettings={() => setIsPersonalSettingsOpen(true)}
        onLogout={() => {
          setCurrentUser(null);
          try { sessionStorage.removeItem("sf_user"); } catch {}
          setSessions([]);
          setTotalCostUsd(0);
          setActiveSessionId(null);
          setAuthForm({ name: "", username: "", phone: "", email: "", password: "" });
        }}
      />

      {currentUser && (
        <PersonalSettingsModal 
          isOpen={isPersonalSettingsOpen}
          onClose={() => setIsPersonalSettingsOpen(false)}
          user={currentUser}
          onSave={handleSavePersonalSettings}
          totalCostUsd={totalCostUsd}
        />
      )}

      {/* Main workspace arena */}
      <div className={`flex-1 flex flex-col min-w-0 bg-white relative transition-all duration-500 ease-in-out ${activeVideo ? 'lg:pl-[60%]' : ''}`}>
        
        {/* Subtle center background radiant spotlight mimic (matches screen 2) */}
        {isEmpty && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(224,242,254,0.35)_0%,_transparent_60%)] pointer-events-none z-0" />
        )}

        {/* Workspace Minimal Header */}
        <header className="h-14 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 bg-white/70 backdrop-blur-md border-b border-slate-100/80">
          <div className="flex items-center gap-3">
            {/* Outer menu button removed as requested - Sidebar handles its own toggle */}
            <div className="flex items-center gap-1">
              <span className="text-[15.5px] font-bold text-slate-700 font-sans">
                {isEmpty ? "ספרא - מחקר תורני מבוסס מקורות" : (
                  activeSession?.title === "ביצירת כותרת..." ? (
                    <span className="text-slate-400 italic animate-pulse">{activeSession?.title}</span>
                  ) : (
                    <TypewriterText text={activeSession?.title || ""} shouldAnimate={activeSession?.isNew} />
                  )
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Model badge removed as requested */}
          </div>
        </header>

        {/* Global failure alerts removed as requested */}

        {/* Scrollable message panel or beautiful greetings layout */}
        <main className="flex-1 overflow-y-auto px-4 py-8 relative z-10">
          {isEmpty ? (
            /* Home Screen Greeting layout */
            <div className="max-w-3xl mx-auto h-full flex flex-col justify-center items-center py-6 px-4">
              
              {/* Centered big typography header matching screen 2 */}
              <motion.div
                initial={{ opacity: 0, y: 110 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                className="text-center mb-10 relative z-0"
              >
                <h1 className="text-4xl sm:text-5xl font-semibold text-slate-900 tracking-tight mb-2">
                  {greetingMessage}
                </h1>
              </motion.div>

              {/* Centered Search Bar wrapper */}
              <motion.div 
                layoutId="search-bar-wrap"
                className="w-full max-w-2xl relative z-10"
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
              >
                {renderSearchBar()}
              </motion.div>
            </div>
          ) : (
            /* Running conversation thread layout */
            <div className="max-w-3xl mx-auto space-y-2">
              {activeSession.messages.map((message, index, arr) => {
                let blockYtUrl = null;
                let contextYtUrl = null;

                if (message.role === 'model') {
                  if (index > 0) {
                    const prevMsg = arr[index - 1];
                    if (prevMsg.attachment?.type === 'youtube' && prevMsg.attachment?.url) {
                      blockYtUrl = prevMsg.attachment.url;
                    } else if (prevMsg.attachments) {
                      const ytAtt = prevMsg.attachments.find(a => a.type === 'youtube');
                      if (ytAtt && ytAtt.url) blockYtUrl = ytAtt.url;
                    }
                  }
                  if (!blockYtUrl && index > 0) {
                    const prevMsg = arr[index - 1];
                    const txtMatch = prevMsg.text.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s]+/);
                    if (txtMatch) blockYtUrl = txtMatch[0].replace(/[.,;?!"']+$/, '');
                  }
                  if (!blockYtUrl) {
                    const txtMatch = message.text.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s]+/);
                    if (txtMatch) blockYtUrl = txtMatch[0].replace(/[.,;?!"']+$/, '');
                  }
                  if (!blockYtUrl) {
                    const chunks = message.groundingMetadata?.groundingChunks || [];
                    for (const chunk of chunks) {
                      if (chunk.web?.uri?.includes('youtube.com') || chunk.web?.uri?.includes('youtu.be')) {
                        blockYtUrl = chunk.web.uri;
                        break;
                      }
                    }
                  }

                  contextYtUrl = blockYtUrl;
                  if (!contextYtUrl) {
                    for (let j = index; j >= 0; j--) {
                      const m = arr[j];
                      if (m.attachment?.type === 'youtube' && m.attachment?.url) {
                        contextYtUrl = m.attachment.url; break;
                      }
                      const txtM = m.text.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s]+/);
                      if (txtM) { contextYtUrl = txtM[0].replace(/[.,;?!"']+$/, ''); break; }
                      const cs = m.groundingMetadata?.groundingChunks || [];
                      for (const c of cs) {
                        if (c.web?.uri?.includes('youtube.com') || c.web?.uri?.includes('youtu.be')) {
                          contextYtUrl = c.web.uri; break;
                        }
                      }
                      if (contextYtUrl) break;
                    }
                  }

                  // If we didn't explicitly find the URL for a block, but we have a context URL 
                  // AND the AI's response uses a timestamp, show the embed block anyway!
                  if (!blockYtUrl && contextYtUrl) {
                    const hasTimestamp = /\[(\d{1,2}:)?(\d{1,2}):(\d{2})\]/.test(message.text);
                    if (hasTimestamp) {
                      blockYtUrl = contextYtUrl;
                    }
                  }
                }

                return (
                  <MessageItem 
                    key={message.id} 
                    message={message} 
                    onSefariaClick={handleSefariaClick}
                    youtubeUrl={contextYtUrl}
                    embedYoutubeUrl={blockYtUrl}
                    generationStatus={generationStatus}
                    onMessageTyped={handleMessageTyped}
                    onVideoClick={(url, title) => setActiveVideo({ url, title })}
                    onRegenerate={() => {
                      const prevMsg = arr[index - 1];
                      if (prevMsg && prevMsg.role === "user") {
                         handleSendMessage(prevMsg.text, message.id);
                      }
                    }}
                    onVersionChange={handleVersionChange}
                  />
                )
              })}
              {isGenerating && (
                <div className="flex justify-start items-center gap-1.5 pr-2 py-6">
                  <div className="book-loader ml-2">
                    <div />
                    <div />
                    <div />
                    <div />
                    <div />
                  </div>
                  <span className="text-[13.5px] font-medium text-slate-500 animate-pulse">
                    {generationStatus}
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Input area precisely matching Google Gemini capsule bar */}
        <footer className={`p-4 bg-white shrink-0 z-30 transition-all duration-500 ${isEmpty ? 'opacity-0 pointer-events-none translate-y-10' : 'opacity-100 translate-y-0'}`}>
          <div className="max-w-2xl mx-auto relative">
            
            {/* Quoted Text Context Bubble */}
            <AnimatePresence>
              {quotedText && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="mb-3 mx-2"
                >
                  <div className="bg-[#f8fafd] border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-start gap-3 relative group overflow-hidden">
                    <div className="absolute top-0 right-0 w-1 h-full bg-slate-300" />
                    <div className="mt-1 shrink-0">
                      <Quote className="w-4 h-4 text-slate-400 rotate-180" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] text-slate-600 line-clamp-2 leading-relaxed font-medium italic">
                        {quotedText}
                      </p>
                    </div>
                    <button
                      onClick={() => setQuotedText(null)}
                      className="p-1.5 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!isEmpty && (
              <motion.div layoutId="search-bar-wrap">
                {renderSearchBar()}
              </motion.div>
            )}

            {/* Bottom Disclaimer precisely mimicking Google Sefra */}
            <p className="text-[10px] text-slate-400 text-center mt-2 font-medium">
              Sefra מבוססת על בינה מלאכותית תורנית בשילוב ספריא ואינטרנט. מראי מקומות נלקחים אוטומטית מספריא.
            </p>
          </div>
        </footer>
      </div>

      {/* Sefaria Side-Drawer (Full Context Source Viewer on the Left) */}
      <SelectionMenu onQuoteText={setQuotedText} onGenerateImage={handleGenerateImage} />

      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1, ease: "linear" }}
            className={`fixed inset-y-0 left-0 z-[60] bg-white flex flex-col font-sans transition-all duration-300 rounded-[28px] m-4 border border-slate-100 shadow-2xl overflow-hidden`}
            dir="rtl"
            style={{ width: "calc(60% - 2rem)", height: "calc(100vh - 2rem)" }}
          >
            {/* Drawer Header */}
            <div className="px-6 h-[72px] flex items-center justify-between shrink-0 bg-slate-50/50 border-b border-slate-100" dir="rtl">
              <div className="flex-1 overflow-hidden">
                <h3 className="text-[18px] font-normal text-slate-800 leading-tight truncate">
                  {activeVideo.title || "סרטון יוטיוב"}
                </h3>
              </div>
              
              <div className="flex items-center gap-3">
                <Tooltip text="פתיחה בדף חדש ב-YouTube">
                  <a 
                    href={activeVideo.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-1.5 rounded-full text-[13px] font-semibold transition"
                  >
                    YouTube-ב פתיחה
                  </a>
                </Tooltip>
                
                <Tooltip text="סגור">
                  <button
                    onClick={() => setActiveVideo(null)}
                    className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-full transition cursor-pointer"
                  >
                    <X className="w-5 h-5" strokeWidth={2} />
                  </button>
                </Tooltip>
              </div>
            </div>

            {/* Video content body wrapper */}
            <div className="flex flex-1 overflow-hidden p-8 items-center justify-center">
              <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-lg border border-slate-200/60">
                <iframe
                  src={`https://www.youtube.com/embed/${getYoutubeId(activeVideo.url)}?autoplay=1&rel=0`}
                  title="YouTube video player"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeSefariaRef && (
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0, width: isSefariaDrawerFull ? "100%" : (window.innerWidth < 640 ? "100%" : "480px") }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 210 }}
            className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-slate-200 flex flex-col font-sans transition-all duration-300`}
            dir="rtl"
          >
            {/* Drawer Header */}
            <div className={`px-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0 transition-all duration-300 ${isSefariaDrawerFull ? 'h-32' : 'h-24'}`}>
              <div className="flex items-center">
                <div className={`${isSefariaDrawerFull ? 'w-48 h-48' : 'w-28 h-28'} flex items-center justify-center overflow-hidden shrink-0 transition-all`} style={{ marginRight: '-20px' }}>
                  <img 
                    src="https://i.ibb.co/MrQ7rVW/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png" 
                    alt="Sefra" 
                    className="w-full h-full object-contain brightness-110"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className={`${isSefariaDrawerFull ? '-mr-8' : '-mr-4'}`}>
                  <h3 className={`${isSefariaDrawerFull ? 'text-2xl' : 'text-lg'} font-extrabold text-slate-950 leading-tight transition-all`}>
                    ספרא &larr; מקור מלא
                  </h3>
                  <span className={`${isSefariaDrawerFull ? 'text-base' : 'text-sm'} font-bold text-slate-400 block transition-all`}>Sefaria Text Context</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Tooltip text={isSefariaDrawerFull ? "צמצם חלון" : "מסך מלא"}>
                  <button
                    onClick={() => setIsSefariaDrawerFull(!isSefariaDrawerFull)}
                    className="p-2.5 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-lg transition cursor-pointer"
                  >
                    {isSefariaDrawerFull ? <Minimize2 className="w-6 h-6" /> : <Maximize2 className="w-6 h-6" />}
                  </button>
                </Tooltip>
                <Tooltip text="סגור">
                  <button
                    onClick={() => {
                      setActiveSefariaRef(null);
                      setSefariaData(null);
                      setIsSefariaDrawerFull(false);
                    }}
                    className="p-1 px-4 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-lg transition text-sm font-bold flex items-center gap-1 cursor-pointer border border-slate-300 shadow-sm"
                  >
                    <span>סגור</span>
                    <X className="w-5 h-5" />
                  </button>
                </Tooltip>
              </div>
            </div>

            {/* Sefaria content body wrapper */}
            <div 
              className="flex-1 overflow-y-auto p-5 space-y-5 relative"
              onMouseUp={handleTextSelection}
            >
              {sefariaLoading ? (
                <div className="h-full flex flex-col items-center justify-center py-16 space-y-4">
                  <div className="w-8 h-8 rounded-full border-3 border-amber-600/30 border-t-amber-700 animate-spin" />
                  <p className="text-xs font-bold text-slate-500 animate-pulse">מושך את המקור...</p>
                </div>
              ) : sefariaError ? (
                <div className="p-4 bg-red-50/50 border border-red-100 rounded-xl space-y-2.5">
                  <p className="text-xs text-red-700 font-bold">{sefariaError}</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
                    מראה מקום מבוקש: <span className="font-sans inline-block bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-bold">{beautifySefariaSlug(activeSefariaRef)}</span>
                  </p>
                  <button
                    onClick={() => handleSefariaClick(activeSefariaRef, activeSefariaQuote || "")}
                    className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg py-1.5 text-xs font-bold transition shadow-3xs"
                  >
                    נסה שוב
                  </button>
                </div>
              ) : sefariaData ? (
                <div className="space-y-4">
                  {/* Sefaria Sidebar Chat Section */}
                  <div className="mb-4 bg-slate-100/50 rounded-2xl p-4 border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-3 text-slate-800 font-extrabold border-b border-slate-200/60 pb-3">
                      <img 
                        src="https://i.ibb.co/fGk1LzNw/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png" 
                        alt="AI" 
                        className="w-12 h-12 object-contain"
                        referrerPolicy="no-referrer"
                      />
                      <span className="text-sm">שאל את ספרא על המקור</span>
                    </div>
                    {sefariaChatMessages.length > 0 && (
                      <div className={`space-y-4 mb-4 overflow-y-auto custom-scrollbar pr-2 mb-4 ${isSefariaDrawerFull ? 'max-h-[400px]' : 'max-h-[160px]'}`}>
                        {sefariaChatMessages.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[92%] ${
                              msg.role === 'user' 
                                ? 'bg-sky-500 text-white rounded-2xl rounded-tr-none px-4 py-2 text-sm shadow-sm' 
                                : 'bg-white border border-slate-100 text-slate-800 rounded-2xl rounded-tl-none px-4 py-3 text-[15.5px] leading-relaxed shadow-xs prose prose-slate prose-sm max-w-none'
                            }`}>
                              {msg.role === 'user' ? msg.content : (
                                <div className="markdown-body">
                                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                        {isSefariaChatLoading && (
                        <div className="flex justify-start items-center gap-1.5 pr-2 py-2">
                          <div className="book-loader ml-2" style={{ transform: 'scale(0.8)' }}>
                            <div />
                            <div />
                            <div />
                          </div>
                          <span className="text-slate-500 font-medium text-xs font-sans tracking-wide">
                            ספרא מעיינת במקור...
                          </span>
                        </div>
                        )}
                      </div>
                    )}
                    <form onSubmit={handleSefariaChatSubmit} className="relative">
                      <input
                        type="text"
                        value={sefariaChatInput}
                        onChange={(e) => setSefariaChatInput(e.target.value)}
                        placeholder="שאל שאלה על המקור..."
                        className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-all shadow-inner"
                      />
                      <button 
                        type={isSefariaChatLoading ? "button" : "submit"}
                        onClick={isSefariaChatLoading ? handleSefariaStopGeneration : undefined}
                        className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 ${
                          isSefariaChatLoading 
                            ? "bg-slate-200 text-slate-500" 
                            : "bg-[#2b7fff] text-white hover:bg-blue-600 shadow-sm hover:shadow active:scale-95"
                        }`}
                      >
                        {isSefariaChatLoading ? (
                          <div className="w-2.5 h-2.5 bg-slate-500 rounded-[1px]" />
                        ) : (
                          <ArrowUp className="w-4 h-4 stroke-[3]" />
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Citations metadata */}
                  <div className="border-b border-slate-100 pb-4 mb-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">מראי מקומות מסווגים</span>
                    <h2 className="text-xl font-extrabold text-slate-950 leading-snug font-sans">
                      {sefariaData.heTitle || sefariaData.heRef || beautifySefariaSlug(activeSefariaRef)}
                    </h2>
                  </div>

                  {/* Sefaria Full Text Display list with highlighting */}
                  <div className="space-y-3 pt-2">
                    {(() => {
                      const flattenSefariaText = (text: any): string[] => {
                        if (!text) return [];
                        if (typeof text === 'string') return [text];
                        if (Array.isArray(text)) {
                          return text.flatMap(item => flattenSefariaText(item));
                        }
                        return [];
                      };

                      const checkParagraphHighlight = (paragraphText: string) => {
                        if (!activeSefariaQuote) return false;
                        const cleanInput = (s: string) => s
                          .replace(/<[^>]*>/g, "") // Strip HTML tags
                          .replace(/[\u0591-\u05C7]/g, "") 
                          .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()[\]"'\-׳״]/g," ")
                          .replace(/\s+/g, " ")
                          .trim();
                        
                        const cleanPara = cleanInput(paragraphText);
                        const cleanQuote = cleanInput(activeSefariaQuote);
                        
                        // Exact or subset match
                        if (cleanPara.includes(cleanQuote) || cleanQuote.includes(cleanPara)) {
                          if (cleanPara.length > 5 && cleanQuote.length > 5) return true;
                        }
                        
                        // Fuzzy match check (significant words from quote appear in correct order)
                        const quoteWords = cleanQuote.split(" ").filter(w => w.length > 2);
                        if (quoteWords.length >= 2) {
                          let lastIdx = -1;
                          let matches = 0;
                          for (const word of quoteWords) {
                            const idx = cleanPara.indexOf(word, lastIdx + 1);
                            if (idx > lastIdx) {
                              lastIdx = idx;
                              matches++;
                            }
                          }
                          // Threshold: At least 25% of the quote or at least 12 words
                          const threshold = Math.max(Math.min(quoteWords.length, 12), Math.ceil(quoteWords.length * 0.25));
                          if (matches >= threshold && matches >= 3) return true;
                        }
                        return false;
                      };

                      const stripNiqqud = (text: string) => text.replace(/[\u0591-\u05C7]/g, "");
                      
                      const rawHeParas = flattenSefariaText(sefariaData.he);
                      const categories = sefariaData.categories || [];
                      
                      const isTanakhValue = isTanakh(categories);
                      const hebrewParas = isTanakhValue ? rawHeParas : rawHeParas.map(stripNiqqud);
                      const englishParas = flattenSefariaText(sefariaData.text);
                      const maxLen = Math.max(hebrewParas.length, englishParas.length);

                      // Determine font class based on categories and titles
                      let fontClass = "font-sans text-[17.5px]";
                      const indexTitle = (sefariaData.indexTitle || "").toLowerCase();
                      const heTitle = (sefariaData.heTitle || "").toLowerCase();
                      
                      if (isRashi(activeSefariaRef || "", heTitle, categories)) {
                        fontClass = "font-rashi text-[21px] text-slate-800 leading-[1.65]"; // Rashi script
                      } else if (isTanakhValue) {
                        fontClass = "font-sbl-hbrw text-[21px] text-slate-900"; // Tanakh is vocalized
                      } else if (isGemara(categories)) {
                        fontClass = "font-vilna text-[19.5px] text-slate-950 font-medium"; // Talmud usually uses Vilna
                      }

                      if (maxLen === 0) {
                        return (
                          <div className="text-center py-8 text-xs text-slate-400 font-semibold">
                            טקסט המקור אינו זמין בשפות אלו או שהחיבור ריק.
                          </div>
                        );
                      }

                      const renderBlocks = [];
                      let foundFirstMatch = false;
                      const isRashiView = isRashi(activeSefariaRef || "", heTitle, categories);

                      for (let i = 0; i < hebrewParas.length; i++) {
                        const heText = hebrewParas[i] || "";
                        if (!heText) continue;

                        const isMatch = checkParagraphHighlight(heText);
                        const addHighlightId = isMatch && !foundFirstMatch;
                        if (addHighlightId) foundFirstMatch = true;

                        let finalContent = "";
                        const isRashiView = isRashi(activeSefariaRef || "", heTitle, categories);

                        if (isRashiView) {
                          // Highlight the full paragraph first to ensure cross-dash quotes work
                          const highlightedAll = (isMatch && activeSefariaQuote) ? highlightHebrewText(heText, activeSefariaQuote, addHighlightId) : heText;
                          
                          // Then try to apply DH styling if it doesn't break the highlight tags
                          const dashMatch = heText.match(/^([^–\-—:]+)([–\-—:])(.*)$/);
                          const hasHighlightTags = highlightedAll.includes("<span");
                          
                          if (dashMatch && !hasHighlightTags) {
                            const dh = dashMatch[1];
                            const dash = dashMatch[2];
                            const body = dashMatch[3];
                            // Clean DH/Body styling for non-highlighted Rashi
                            finalContent = `<span class="font-vilna font-bold text-[19px]">${dh}</span>${dash}<span class="font-rashi text-[21.5px] leading-[1.5]">${body}</span>`;
                          } else {
                            // If it has highlights or no dash, just use the Rashi script for the whole thing
                            // (Rashi script is the user's preferred font for the body)
                            finalContent = `<span class="font-rashi text-[21.5px] leading-[1.5]">${highlightedAll}</span>`;
                          }
                        } else {
                          finalContent = isMatch && activeSefariaQuote
                            ? highlightHebrewText(heText, activeSefariaQuote, addHighlightId)
                            : heText;
                        }

                        renderBlocks.push(
                          <p 
                            key={i}
                            className={`mb-4 ${isRashiView ? "" : fontClass} text-slate-800 leading-relaxed font-normal last:mb-0 text-right ${isMatch ? 'bg-indigo-50/20' : ''}`} 
                            dir="rtl"
                            dangerouslySetInnerHTML={{ __html: finalContent }}
                          />
                        );
                      }

                      return (
                        <div className="bg-white border text-right border-slate-200 rounded-xl p-5 shadow-xs">
                          {renderBlocks}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-slate-400 text-xs font-semibold">
                  לחץ על קישור מקור בשיחה לצפייה מלאה.
                </div>
              )}
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Selection Tooltip "Ask Sefra" ONLY */}
      {selectionTooltip && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 5 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          style={{ position: 'fixed', left: selectionTooltip.x, top: selectionTooltip.y, zIndex: 9999, transform: 'translateX(-50%)' }}
          className="flex items-center gap-2"
        >
          <button
            className="bg-slate-900 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-xl flex items-center gap-2 cursor-pointer border border-white/20 whitespace-nowrap hover:bg-slate-800 transition-colors"
            onClick={handleAskSefra}
          >
            <Quote className="w-3 h-3 text-amber-400" />
            שאל את ספרא
          </button>
        </motion.div>
      )}
    </div>
  );
}

function highlightHebrewText(text: string, quote: string, addId: boolean = false): string {
  if (!quote) return text;

  const clean = (s: string) => {
    return s
      .replace(/<[^>]*>/g, "") // Strip HTML tags
      .replace(/[\u0591-\u05C7]/g, "") // remove Hebrew nekudot
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()[\]"'\-׳״]/g, " ") // remove punctuation
      .replace(/\s+/g, " ")
      .trim();
  };

  const cleanQuote = clean(quote);
  const cleanText = clean(text);
  if (!cleanQuote || cleanQuote.length < 2) return text;

  const highlightClass = "bg-indigo-100/80 font-bold border-b-2 border-indigo-300/50 px-0.5 rounded-sm text-slate-900";
  const markStyle = `${addId ? 'id="sefaria-highlighted-quote"' : ''} class="${highlightClass}"`;

  // 0. Check for substantial subset match (cross-paragraph support)
  // If the quote contains the whole paragraph, highlight the whole paragraph
  if (cleanQuote.length > 30 && cleanQuote.includes(cleanText) && cleanText.length > 15) {
    return `<span ${markStyle}>${text}</span>`;
  }

  // 1. Try exact match first
  if (text.includes(quote)) {
    const escapedQuote = quote.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(escapedQuote, 'g'), `<span ${markStyle}>${quote}</span>`);
  }

  try {
    // 2. Try the permissive regex for full quote
    const buildRegexPattern = (q: string) => {
      return q.split("").map((char) => {
        // Handle spelling variations: 'י' and 'ו' can often be added or removed in Hebrew
        if (char === 'י' || char === 'ו') {
          return char + "?[\u0591-\u05C7]*[.,'\"׳״\\-()[\\]]*(?:<[^>]*>)*";
        }
        if (/[\u05D0-\u05EA]/.test(char)) {
          // Allow optional 'י' or 'ו' after any letter to handle scripta plena/defectiva
          return char + "[\u0591-\u05C7]*[יו]?[.,'\"׳״\\-()[\\]]*(?:<[^>]*>)*"; 
        }
        if (/\s+/.test(char)) {
          // allow any sequence of whitespace, punctuation, niqqud, and HTML tags between words
          return "[\\s\\u0591-\u05C7.,;:\\-'\"׳״!()[\\]<>\\/]+(?:<[^>]*>)*[\\s\\u0591-\u05C7.,;:\\-'\"׳״!()[\\]<>\\/]*";
        }
        return /[.*+?^${}()|[\]\\]/.test(char) ? "\\" + char : char;
      }).join("");
    };

    const escapedPattern = buildRegexPattern(cleanQuote);
    const regex = new RegExp(`(${escapedPattern})`, "i"); // Use case-insensitive just in case
    const match = text.match(regex);
    if (match) {
      return text.replace(regex, `<span ${markStyle}>$1</span>`);
    }

    // 3. Robust partial match: try finding the longest contiguous fragments
    const words = cleanQuote.split(" ").filter(w => w.length >= 2);
    if (words.length > 0) {
      // Find the first and last word that appear in the text
      let firstMatchIdx = -1;
      let lastMatchIdx = -1;
      
      // We try to find where the quote "starts" and "ends" in this paragraph
      for (let i = 0; i < words.length; i++) {
        const wordPattern = buildRegexPattern(words[i]);
        if (new RegExp(wordPattern).test(text)) {
          if (firstMatchIdx === -1) firstMatchIdx = i;
          lastMatchIdx = i;
        }
      }

      // If we found a significant range of words from the quote (at least 3 words matching)
      if (firstMatchIdx !== -1 && lastMatchIdx !== -1 && (lastMatchIdx - firstMatchIdx >= 2)) {
        const firstWordPattern = buildRegexPattern(words[firstMatchIdx]);
        const lastWordPattern = buildRegexPattern(words[lastMatchIdx]);
        
        // This regex tries to capture everything from the first matched word to the last matched word
        // with everything in between
        const rangePattern = `(${firstWordPattern})[\\s\\S]*?(${lastWordPattern})`;
        try {
          const rangeRegex = new RegExp(rangePattern);
          const rangeMatch = text.match(rangeRegex);
          if (rangeMatch) {
             return text.replace(rangeRegex, `<span ${markStyle}>$&</span>`);
          }
        } catch (e) {
          // fallback to partial windows
        }
      }
    }

    // 4. Fallback: try decreasing windows of words
    for (let len = Math.min(words.length, 25); len >= 5; len--) {
      // Try different start positions in the quote to find a match in this paragraph
      // We only try a few starting positions to keep it performant
      const step = len >= 8 ? 2 : 1;
      for (let start = 0; start <= words.length - len; start += step) {
        const partialQuote = words.slice(start, start + len).join(" ");
        const partialPattern = buildRegexPattern(partialQuote);
        try {
          const partialRegex = new RegExp(`(${partialPattern})`, "g");
          if (partialRegex.test(text)) {
            return text.replace(partialRegex, `<span ${markStyle}>$1</span>`);
          }
        } catch (e) {
          // ignore invalid regex
        }
      }
    }
    
    // Also try the same from the middle/end if quote is very long? 
    // Usually the start of the quote is in the first paragraph.
  } catch (e) {
    console.error("Highlighting regex error:", e);
  }

  return text;
}

// Beautiful typewriter effect component for titles
const TypewriterText: React.FC<{ text: string, shouldAnimate?: boolean }> = ({ text, shouldAnimate = true }) => {
  const [displayText, setDisplayText] = useState<string>(shouldAnimate ? "" : text);
  const [isDone, setIsDone] = useState(!shouldAnimate);

  useEffect(() => {
    if (!shouldAnimate) {
      setDisplayText(text);
      setIsDone(true);
      return;
    }

    setDisplayText("");
    setIsDone(false);
    
    let i = 0;
    const interval = setInterval(() => {
      setDisplayText(text.substring(0, i + 1));
      i++;
      if (i >= text.length) {
        clearInterval(interval);
        setIsDone(true);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [text, shouldAnimate]);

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