import React from "react";
import { createPortal } from "react-dom";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import { Message, GroundingChunk } from "../types";
import { 
  Globe, 
  ArrowUpRight, 
  Search, 
  FileText, 
  Sparkles, 
  Copy, 
  RotateCw, 
  ThumbsUp, 
  ThumbsDown, 
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Scissors,
  Volume2,
  Mail,
  Flag,
  Share2,
  BookOpen,
  Quote,
  Download,
  Check,
  X,
  Undo,
  Redo,
  ArrowLeft,
  Share,
  Maximize2,
  Youtube,
  Sidebar
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Tooltip } from "./Tooltip";

const LiveTimer = () => {
  const [ms, setMs] = React.useState(0);
  
  React.useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      setMs(Date.now() - start);
    }, 50); // Update every 50ms for smooth millisecond display
    return () => clearInterval(interval);
  }, []);

  return <span className="text-xs text-slate-400 font-mono">{(ms / 1000).toFixed(3)}s</span>;
};

const getHebrewGematria = (num: number): string => {
  if (num <= 0 || num > 1000) return num.toString();
  
  if (num === 15) return "טו";
  if (num === 16) return "טז";

  const letters: [number, string][] = [
    [400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"],
    [90, "צ"], [80, "פ"], [70, "ע"], [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"],
    [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"], [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"]
  ];
  
  let result = "";
  let temp = num;

  for (const [val, char] of letters) {
    while (temp >= val) {
      result += char;
      temp -= val;
    }
  }
  return result;
};

const addGershayim = (str: string): string => {
  if (str.length === 1) {
    return str + "׳";
  } else if (str.length > 1) {
    return str.slice(0, -1) + "״" + str.slice(-1);
  }
  return str;
};

export const beautifySefariaSlug = (slug: string): string => {
  if (!slug) return "";
  
  // Normalize both separators: dots and spaces (often used in English labels)
  let cleanSlug = slug.replace(/_/g, " ").replace(/\./g, " ");
  
  const tractateMap: Record<string, string> = {
    "Berakhot": "ברכות",
    "Shabbat": "שבת",
    "Eruvin": "עירובין",
    "Pesachim": "פסחים",
    "Shekalim": "שקלים",
    "Yoma": "יומא",
    "Sukkah": "סוכה",
    "Beitzah": "ביצה",
    "Rosh Hashanah": "ראש השנה",
    "Taanit": "תענית",
    "Megillah": "מגילה",
    "Moed Katan": "מועד קטן",
    "Chagigah": "חגיגה",
    "Yevamot": "יבמות",
    "Ketubot": "כתובות",
    "Nedarim": "נדרים",
    "Nazir": "נזיר",
    "Sotah": "סוטה",
    "Gittin": "גיטין",
    "Kiddushin": "קידושין",
    "Bava Kamma": "בבא קמא",
    "Bava Metzia": "בבא מציעא",
    "Bava Batra": "בבא בתרא",
    "Sanhedrin": "סנהדרין",
    "Makkot": "מכות",
    "Shevuot": "שבועות",
    "Avodah Zarah": "עבודה זרה",
    "Horayot": "הוראות",
    "Zevachim": "זבחים",
    "Menachot": "מנחות",
    "Chullin": "חולין",
    "Bekhorot": "בכורות",
    "Arakhin": "ערכין",
    "Temurah": "תמורה",
    "Keritot": "כריתות",
    "Meilah": "מעילה",
    "Tamid": "תמיד",
    "Niddah": "נידה",
    "Genesis": "בראשית",
    "Exodus": "שמות",
    "Leviticus": "ויקרא",
    "Numbers": "במדבר",
    "Deuteronomy": "דברים",
    "Joshua": "יהושע",
    "Judges": "שופטים",
    "I Samuel": "שמואל א׳",
    "II Samuel": "שמואל ב׳",
    "I Kings": "מלכים א׳",
    "II Kings": "מלכים ב׳",
    "Isaiah": "ישעיהו",
    "Jeremiah": "ירמיהו",
    "Ezekiel": "יחזקאל",
    "Hosea": "הושע",
    "Joel": "יואל",
    "Amos": "עמוס",
    "Obadiah": "עובדיה",
    "Jonah": "יונה",
    "Micah": "מיכה",
    "Nahum": "נחום",
    "Habakkuk": "חבקוק",
    "Zephaniah": "צפניה",
    "Haggai": "חגי",
    "Zechariah": "זכריה",
    "Malachi": "מלאכי",
    "Psalms": "תהילים",
    "Proverbs": "משלי",
    "Job": "איוב",
    "Song of Songs": "שיר השירים",
    "Ruth": "רות",
    "Lamentations": "איכה",
    "Ecclesiastes": "קהלת",
    "Esther": "אסתר",
    "Daniel": "דניאל",
    "Ezra": "עזרא",
    "Nehemiah": "נחמיה",
    "I Chronicles": "דברי הימים א׳",
    "II Chronicles": "דברי הימים ב׳",
    "Shulchan Arukh": "שולחן ערוך",
    "Orach Chayim": "אורח חיים",
    "Yoreh Deah": "יורה דעה",
    "Even HaEzer": "אבן העזר",
    "Choshen Mishpat": "חושן משפט",
    "Mishneh Torah, Sabbath": "משנה תורה, הלכות שבת",
    "Mishneh Torah": "משנה תורה"
  };

  // Replace book names
  let bookFound = false;
  let resultText = cleanSlug;

  // Sort keys by length descending to match longest matches first (e.g. "Bava Kamma" before "Bava")
  const sortedEngNames = Object.keys(tractateMap).sort((a, b) => b.length - a.length);

  for (const eng of sortedEngNames) {
    const heb = tractateMap[eng];
    // Match either at start or after a space/separator
    const regex = new RegExp("(^|\\s|,)" + eng + "($|\\s|,|:)", "i");
    if (regex.test(resultText)) {
      resultText = resultText.replace(eng, heb);
      bookFound = true;
      break; 
    }
  }

  // If no book found and it's a known slug format, try parts
  const parts = resultText.split(/\s+|:/);
  if (parts.length <= 1) return resultText;

  const coords: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    if (!p) continue;

    // Check if it looks like a coordinate (26a, 5, 2:5)
    const pageMatch = p.match(/^(\d+)([ab])$/i);
    if (pageMatch) {
      const num = parseInt(pageMatch[1], 10);
      const sideLetter = pageMatch[2].toLowerCase();
      const gemNum = getHebrewGematria(num);
      const gemSide = sideLetter === "a" ? "א׳" : "ב׳";
      coords.push(`${addGershayim(gemNum)} ${gemSide}`);
    } else if (/^\d+$/.test(p)) {
      const num = parseInt(p, 10);
      coords.push(addGershayim(getHebrewGematria(num)));
    } else {
      // Keep as is (likely the book name already translated or something else)
      coords.push(p);
    }
  }

  // Final assembly
  if (coords.length > 1) {
    const book = coords[0];
    const rest = coords.slice(1);
    
    // Check if it ends with a number (verse/halakha)
    if (/[\u05D0-\u05EA]/.test(rest[rest.length-1]) === false && /^\d+$/.test(parts[parts.length-1])) {
       // It's a coordinate that was gematrized
       if (rest.length > 1) {
         return `${book} ${rest.slice(0, -1).join(" ")}:${rest[rest.length-1]}`;
       }
    }
    return coords.join(" ");
  }

  return resultText;
};

const citationStarters = [
  "במסכת", "מסכת", "בספר", "ספר", "בפרק", "פרק", "בפסוק", "פסוק", "בסימן", "סימן", "בסעיף", "סעיף", "הלכות", "הלכה", "בגמרא",
  "ברכות", "שבת", "עירובין", "פסחים", "שקלים", "יומא", "סוכה", "ביצה", "ראש השנה", "תענית", "מגילה", "מועד קטן", "חגיגה",
  "יבמות", "כתובות", "נדרים", "נזיר", "סוטה", "גיטין", "קידושין", "בבא קמא", "בבא מציעא", "בבא בתרא", "סנהדרין", "מכות",
  "שבועות", "עבודה זרה", "הוריות", "זבחים", "מנחות", "חולין", "בכורות", "ערכין", "תמורה", "כריתות", "מעילה", "תמיד", "נידה",
  "בראשית", "שמות", "ויקרא", "במדבר", "דברים", "יהושע", "שופטים", "שמואל", "מלכים", "ישעיהו", "ירמיהו", "יחזקאל", "הושע",
  "יואל", "עמוס", "עובדיה", "יונה", "מיכה", "נחום", "חבקוק", "צפניה", "חגי", "זכריה", "מלאכי", "תהילים", "משלי", "איוב",
  "שיר השירים", "רות", "איכה", "קהלת", "אסתר", "דניאל", "עזרא", "נחמיה", "דברי הימים", "שולחן ערוך", "רמב״ם", "רמב\"ם", "משנה תורה",
  "אורח חיים", "יורה דעה", "אבן העזר", "חושן משפט", "זוהר"
];

const extractCitationFromPrecedingText = (precedingText: string, _quote?: string): { citationLabel: string, prefixText: string } => {
  const trimmed = precedingText.trimEnd();
  
  let bestIndex = -1;
  for (const starter of citationStarters) {
    const index = trimmed.lastIndexOf(starter);
    if (index > bestIndex) {
      if (trimmed.length - index < 120) {
        const beforeChar = trimmed[index - 1];
        const isWordBoundaryBefore = index === 0 || /[\s,.:\-();"'\s\*]/.test(beforeChar);
        if (isWordBoundaryBefore) bestIndex = index;
      }
    }
  }

  if (bestIndex !== -1) {
    let citation = trimmed.slice(bestIndex);
    citation = citation.replace(/\*+$/, "");
    if (citation.length <= 100) {
      let prefixIdx = bestIndex;
      if (trimmed[bestIndex - 1] === "*" && trimmed[bestIndex - 2] === "*") {
        prefixIdx = bestIndex - 2;
      } else if (trimmed[bestIndex - 1] === "*") {
        prefixIdx = bestIndex - 1;
      }
      return { citationLabel: citation.trim(), prefixText: precedingText.slice(0, prefixIdx) };
    }
  }

  const match = trimmed.match(/([\u0590-\u05FF0-9׳״\s"'\(\)\-\:\,\.\/\*]+)$/);
  if (match) {
    let candidate = match[1].trim().replace(/\*+$/, "").replace(/^\*+/, "");
    const words = candidate.split(/\s+/);
    if (words.length > 8) candidate = words.slice(-8).join(" ");
    const hasHebrew = /[\u0590-\u05FF]/.test(candidate);
    if (hasHebrew && candidate.length >= 3) {
      const idx = precedingText.lastIndexOf(candidate);
      if (idx !== -1) return { citationLabel: candidate, prefixText: precedingText.slice(0, idx) };
    }
  }
  return { citationLabel: "", prefixText: precedingText };
};

const preprocessMessageText = (text: string): string => {
  if (!text) return "";
  const pattern = /\[SefariaRef:\s*([^|\]]+)\s*\|\s*([^|\]]+)(?:\s*\|\s*([^\]]+))?\]/g;
  let lastIndex = 0;
  let result = "";
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const slug = match[1].trim();
    const quote = match[2].trim();
    const label = match[3] ? match[3].trim() : null;
    const tagIndex = match.index;
    const precedingText = text.slice(lastIndex, tagIndex);
    let finalLabel = "";
    let prefixText = precedingText;
    
    if (label) {
      finalLabel = beautifySefariaSlug(label);
    } else {
      const extracted = extractCitationFromPrecedingText(precedingText, quote);
      finalLabel = extracted.citationLabel || beautifySefariaSlug(slug);
      prefixText = extracted.prefixText;
    }
    const encodedSlug = encodeURIComponent(slug.replace(/\s+/g, "_"));
    const encodedQuote = encodeURIComponent(quote);
    result += prefixText + `**[${finalLabel}](sefaria://${encodedSlug}?quote=${encodedQuote})**`;
    lastIndex = pattern.lastIndex;
  }
  result += text.slice(lastIndex);
  
  result = result.replace(/\[([^\]\[\n]+)\]\(sefaria:\/\/([^)]+)\)/g, (match, label, url) => {
    let ref = url;
    let quote = "";
    if (url.includes("?quote=")) {
      const parts = url.split("?quote=");
      ref = parts[0];
      quote = parts.slice(1).join("?quote=");
    }
    const safeDecode = (str: string) => { try { return decodeURIComponent(str); } catch { return str; } };
    const safeSlug = encodeURIComponent(safeDecode(ref.trim()).replace(/\s+/g, "_"));
    const safeQuote = encodeURIComponent(safeDecode(quote.trim()));
    return `[${label}](sefaria://${safeSlug}?quote=${safeQuote})`;
  });

  const validLinks: string[] = [];
  let tempResult = result.replace(/\[([^\]\[\n]+)\]\(sefaria:\/\/([^)]+)\)/g, (match) => {
    validLinks.push(match);
    return `###VALID_LINK_${validLinks.length - 1}###`;
  });
  tempResult = tempResult.replace(/\]?\(?sefaria:\/\/[^\s\)]+\)?\*?/g, '');
  result = tempResult.replace(/###VALID_LINK_(\d+)###/g, (m, i) => validLinks[parseInt(i, 10)] || m);
  return result;
};


interface MessageItemProps {
  message: Message;
  onSefariaClick: (ref: string, quote: string) => void;
  youtubeUrl?: string | null;
  embedYoutubeUrl?: string | null;
  generationStatus?: string;
  onMessageTyped?: (id: string) => void;
  onVideoClick?: (url: string, title?: string) => void;
  onRegenerate?: () => void;
  onVersionChange?: (messageId: string, index: number) => void;
}

export const MessageItem = React.memo<MessageItemProps>(({ message, onSefariaClick, youtubeUrl, embedYoutubeUrl, generationStatus, onMessageTyped, onVideoClick, onRegenerate, onVersionChange }) => {
  const isUser = message.role === "user";
  const [moreMenuOpen, setMoreMenuOpen] = React.useState(false);
  const [voted, setVoted] = React.useState<'up' | 'down' | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Typing effect state
  const [displayedText, setDisplayedText] = React.useState(isUser || message.isStreaming ? message.text : "");
  const [typingFinished, setTypingFinished] = React.useState(isUser || message.isStreaming ? true : false);
  const typingRef = React.useRef<NodeJS.Timeout | null>(null);

  const [isFullScreen, setIsFullScreen] = React.useState(false);
  const [fullScreenImage, setFullScreenImage] = React.useState<string | null>(null);
  const [copyingImage, setCopyingImage] = React.useState(false);
  const [sharingImage, setSharingImage] = React.useState(false);

  const handleDownloadImage = (url: string, filename: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "sefara-generated-image.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyImage = async (url: string) => {
    if (copyingImage) return;
    setCopyingImage(true);
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
    } catch (err) {
      console.error("Failed to copy image:", err);
      // Fallback for simple data URL copy if needed
    } finally {
      setTimeout(() => setCopyingImage(false), 2000);
    }
  };

  const handleShareImage = async (url: string) => {
    if (sharingImage) return;
    setSharingImage(true);
    try {
      if (navigator.share) {
        const response = await fetch(url);
        const blob = await response.blob();
        const file = new File([blob], "image.png", { type: blob.type });
        await navigator.share({
          files: [file],
          title: 'Sefra Image',
          text: 'Check out this Torah illustration from Sefra',
        });
      } else {
        await handleCopyImage(url);
      }
    } catch (err) {
      console.error("Failed to share:", err);
    } finally {
      setTimeout(() => setSharingImage(false), 2000);
    }
  };

  React.useEffect(() => {
    // If it's a user message, just show it
    if (isUser || message.isStreaming) {
      setDisplayedText(message.text);
      setTypingFinished(true);
      return;
    }

    // If it's a model message that hasn't been typed yet
    if (!message.isStreaming && !typingFinished && !message.wasTyped && displayedText === "") {
      const fullText = message.text;
      let currentIndex = 0;
      
      // High-speed typing for Torah responses
      const charsPerTick = fullText.length > 1000 ? 15 : 8; 

      const type = () => {
        if (currentIndex < fullText.length) {
          setDisplayedText(fullText.slice(0, currentIndex + charsPerTick));
          currentIndex += charsPerTick;
          typingRef.current = setTimeout(type, 1);
        } else {
          setDisplayedText(fullText);
          setTypingFinished(true);
          if (onMessageTyped) onMessageTyped(message.id);
        }
      };

      type();
    } else {
      // If was already typed or should not type (historical)
      setDisplayedText(message.text);
      setTypingFinished(true);
    }

    return () => {
      if (typingRef.current) clearTimeout(typingRef.current);
    };
  }, [message.text, message.isStreaming, isUser, message.wasTyped]);

  const chunks: GroundingChunk[] = message.groundingMetadata?.groundingChunks || [];
  const searchQueries = message.groundingMetadata?.webSearchQueries || [];

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const videoUrlToUse = !isUser && !message.isStreaming ? (youtubeUrl || null) : null;
  const embedVideoUrlToUse = !isUser && !message.isStreaming ? (embedYoutubeUrl || null) : null;
  const [ytDetails, setYtDetails] = React.useState<{title: string, author_name: string} | null>(null);

  React.useEffect(() => {
    if (embedVideoUrlToUse && !ytDetails) {
      fetch(`/api/youtube-info?url=${encodeURIComponent(embedVideoUrlToUse)}`)
        .then(res => res.json())
        .then(data => {
          if (data.title) {
            setYtDetails({ title: data.title, author_name: data.author_name });
          }
        })
        .catch(console.error);
    }
  }, [embedVideoUrlToUse]);

  const getYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const preprocessMessageTextWithTimestamps = (text: string): string => {
    let processed = preprocessMessageText(text);
    
    // Pattern for [MM:SS] or [HH:MM:SS] or [SS]
    const timestampRegex = /\[(\d{1,2}:)?(\d{1,2}):(\d{2})\]/g;
    
    if (videoUrlToUse) {
      processed = processed.replace(timestampRegex, (match, hh, mm, ss) => {
        const h = hh ? parseInt(hh.replace(':', ''), 10) : 0;
        const m = parseInt(mm, 10);
        const s = parseInt(ss, 10);
        const totalSeconds = h * 3600 + m * 60 + s;
        
        let targetUrl = videoUrlToUse.startsWith('http') ? videoUrlToUse : `https://${videoUrlToUse}`;
        try {
          const urlObj = new URL(targetUrl);
          urlObj.searchParams.set('t', `${totalSeconds}s`);
          targetUrl = urlObj.toString();
        } catch (e) {
          if (targetUrl.includes('?')) {
            targetUrl += `&t=${totalSeconds}s`;
          } else {
            targetUrl += `?t=${totalSeconds}s`;
          }
        }
        
        const timeText = `${hh || ""}${mm}:${ss}`;
        return `[${timeText}](${targetUrl})`;
      });
    }
    
    return processed;
  };

  const getDomainFromChunk = (chunk: GroundingChunk) => {
    let domain = "";
    if (chunk.web?.uri) {
      if (chunk.web.uri.includes("vertexaisearch.cloud.google.com") && chunk.web.title) {
         // Title often contains the actual domain like "daat.ac.il" 
         try {
           return new URL(chunk.web.title.startsWith('http') ? chunk.web.title : `https://${chunk.web.title}`).hostname.replace("www.", "");
         } catch {
           return chunk.web.title;
         }
      }
      try {
        domain = new URL(chunk.web.uri).hostname.replace("www.", "");
      } catch {
        // ignore
      }
    }
    return domain;
  };

  const getFaviconUrl = (domain: string) => {
    return `https://www.google.com/s2/favicons?sz=32&domain=${domain}`;
  };

  return (
    <>
    <div
      className={`w-full flex flex-col mb-8 ${isUser ? "items-start" : "items-stretch"}`}
      dir="rtl"
      data-role={message.role}
    >
      {/* 1. User Message (Pill container on the upper right/center) */}
      {isUser ? (
        <div className="mr-auto max-w-[85%] sm:max-w-[70%] flex flex-col gap-2">
          {message.quoteContext && (
            <div className="bg-[#f8fafd] border-r-4 border-slate-300 pr-4 py-2 pl-2 rounded-l-xl rounded-tr-xl flex items-start gap-2 shadow-sm mb-1 opacity-90">
              <Quote className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0 rotate-180" />
              <p className="text-[13px] text-slate-500 italic line-clamp-2 leading-relaxed">
                {message.quoteContext}
              </p>
            </div>
          )}
          {message.attachment?.type === 'image' && message.attachment.url && (
            <div className="mr-0 relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0 mb-1">
              <img 
                src={message.attachment.url} 
                alt="Uploaded" 
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-3 mb-2 w-full">
              {message.attachments.map((att, i) => (
                 att.type === 'image' && (att.data || att.url) && (
                    <div 
                      key={i} 
                      className="mr-0 relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0 cursor-pointer group/userimg"
                      onClick={() => {
                        setFullScreenImage(att.data ? `data:${att.mimeType};base64,${att.data}` : att.url || null);
                        setIsFullScreen(true);
                      }}
                    >
                      <img 
                        src={att.data ? `data:${att.mimeType};base64,${att.data}` : (att.url || undefined)} 
                        alt="Uploaded" 
                        className="w-full h-full object-cover transition-transform group-hover/userimg:scale-110"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover/userimg:bg-black/10 transition-colors flex items-center justify-center">
                        <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover/userimg:opacity-100 transition-opacity" />
                      </div>
                    </div>
                 )
              ))}
            </div>
          )}
          <div className="bg-[#f0f4f9] hover:bg-[#e9eef6] text-[#1f1f1f] rounded-3xl px-6 py-4.5 shadow-2xs font-sans transition-all duration-200 border border-slate-200/20 text-right leading-relaxed text-[17.5px]">
            {message.text}
          </div>
        </div>
      ) : (
        /* 2. Model Message - Clean flow on the workspace canvas, no cards */
        <div className="w-full text-right" dir="rtl">
          {/* Header row with Sefra logo removed as requested */}
          
          {/* Model Loading / Thinking Indicator removed as requested to keep only the bottom one */}
          {message.isStreaming ? null : (
            <div className="pr-1 sm:pr-7 max-w-5xl text-[#1f1f1f] text-[17.5px] leading-relaxed font-sans prose prose-slate">
              {message.attachment?.type === 'image' && message.attachment.url && (
                <div className="relative group mb-6 rounded-3xl overflow-hidden border border-slate-200 shadow-lg max-w-2xl bg-slate-50">
                  <img 
                    src={message.attachment.url} 
                    alt={message.attachment.name || "תמונה שנוצרה"} 
                    className="w-full h-auto object-cover max-h-[600px] block cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                    onClick={() => {
                      setFullScreenImage(message.attachment?.url || null);
                      setIsFullScreen(true);
                    }}
                  />
                  
                  {/* Floating Action Buttons Overlay */}
                  <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Tooltip text="שיתוף">
                      <button 
                        onClick={() => handleShareImage(message.attachment?.url!)}
                        className="w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center text-slate-700 hover:bg-white active:scale-95 transition-all cursor-pointer"
                      >
                        {sharingImage ? <Check className="w-5 h-5 text-emerald-600" /> : <Share className="w-5 h-5" />}
                      </button>
                    </Tooltip>
                    <Tooltip text="העתק">
                      <button 
                        onClick={() => handleCopyImage(message.attachment?.url!)}
                        className="w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center text-slate-700 hover:bg-white active:scale-95 transition-all cursor-pointer"
                      >
                        {copyingImage ? <Check className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </Tooltip>
                    <Tooltip text="הורדה">
                      <button 
                        onClick={() => handleDownloadImage(message.attachment?.url!, message.attachment?.name!)}
                        className="w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center text-slate-700 hover:bg-white active:scale-95 transition-all cursor-pointer"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              )}


              {message.error && message.text === "" && (
                <div className="inline-flex items-center gap-2 mb-3 text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5 text-xs font-semibold">
                  <span>שגיאה במערכת. אנא בדוק את החיבור והגדרות ה-API.</span>
                </div>
              )}
              {message.isStreaming && displayedText === "" ? (
                <div className="space-y-3.5 pr-1 sm:pr-7 animate-pulse py-4">
                  <div className="flex items-center gap-2 mb-2 text-slate-500">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">{generationStatus || "מעבד תשובה..."}</span>
                    <span className="text-xs">&middot;</span>
                    <LiveTimer />
                  </div>
                  <div className="h-4 bg-slate-100 rounded-full w-4/5"></div>
                  <div className="h-4 bg-slate-200/60 rounded-full w-full"></div>
                  <div className="h-4 bg-slate-100 rounded-full w-3/4"></div>
                  <div className="h-4 bg-slate-100 rounded-full w-5/6"></div>
                </div>
              ) : (
                <ReactMarkdown
                  urlTransform={(url) => url.startsWith("sefaria://") ? url : defaultUrlTransform(url)}
                components={{
                  p: ({ children }) => <p className="mb-4 text-[#1f1f1f] text-[17.5px]" dir="auto">{children}</p>,
                  h1: ({ children }) => <h1 className="text-[26px] font-bold mt-7 mb-4 text-slate-900 pb-1 border-b border-slate-100" dir="auto">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-[22px] font-bold mt-6 mb-3 text-slate-900" dir="auto">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-[19px] font-bold mt-5 mb-2.5 text-slate-800" dir="auto">{children}</h3>,
                  ul: ({ children }) => <ul className="list-disc list-inside mb-4 pr-3 space-y-2 text-[#1f1f1f]" dir="auto">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside mb-4 pr-3 space-y-2 text-[#1f1f1f]" dir="auto">{children}</ol>,
                  li: ({ children }) => <li className="text-[17.5px] leading-relaxed text-[#1f1f1f]" dir="auto">{children}</li>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-r-4 border-slate-300 pr-4 italic my-3 text-slate-600 bg-slate-50/50 py-1 rounded" dir="auto">
                      {children}
                    </blockquote>
                  ),
                  a: ({ href, children }) => {
                    if (!href) return <span>{children}</span>;

                    let isSefaria = false;
                    let refToUse = "";
                    let quoteToUse = "";

                    // Normalize href
                    const cleanHrefStr = href.trim();

                    // Case 1: Custom protocol sefaria://
                    if (cleanHrefStr.startsWith("sefaria://")) {
                      isSefaria = true;
                      try {
                        const cleanHref = cleanHrefStr.replace("sefaria://", "");
                        const parts = cleanHref.split("?");
                        refToUse = parts[0];
                        const quoteParam = parts[1] || "";
                        const quoteMatch = quoteParam.match(/quote=([^&]+)/);
                        quoteToUse = quoteMatch ? decodeURIComponent(quoteMatch[1].replace(/\+/g, " ")) : "";
                      } catch (e) {
                        refToUse = cleanHrefStr.replace("sefaria://", "");
                      }
                    } 
                    // Case 2: Standard Sefaria URL (e.g., https://www.sefaria.org/Genesis.1.1?lang=bi)
                    else if (cleanHrefStr.includes("sefaria.org")) {
                      isSefaria = true;
                      try {
                        // Extract ref after domain
                        const urlObj = new URL(cleanHrefStr.startsWith("http") ? cleanHrefStr : `https://${cleanHrefStr}`);
                        const cleanPath = urlObj.pathname.replace(/^\//, ""); // Remove starting "/"
                        const parts = cleanPath.split("?");
                        refToUse = parts[0];
                        
                        // Parse any quote from query params if there is one
                        const quoteParam = urlObj.searchParams.get("quote") || "";
                        quoteToUse = quoteParam;
                      } catch (e) {
                        const match = cleanHrefStr.match(/sefaria\.org\/([^\/?#]+)/);
                        if (match) {
                          refToUse = match[1];
                        }
                      }
                    }
                    // Case 3: Relative path/slug (e.g. Genesis.1.1, Shabbat.152a, relative to base instead of HTTP protocol)
                    else if (!/^(https?:\/\/|mailto:|tel:|\s*#)/i.test(cleanHrefStr)) {
                      isSefaria = true;
                      refToUse = cleanHrefStr;
                    }

                    if (isSefaria && refToUse) {
                      const displayLabel = children || beautifySefariaSlug(refToUse);
                      const decodedQuote = (() => {
                        try { return decodeURIComponent(quoteToUse); } catch { return quoteToUse; }
                      })();
                      
                      const tooltipText = "לחץ להצגת המקור המלא";

                      return (
                        <Tooltip text={tooltipText}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log("Sefaria source click triggered:", refToUse);
                              onSefariaClick(refToUse, quoteToUse);
                            }}
                            className="inline-flex items-center gap-1.5 mx-1 px-1.5 py-0.5 bg-slate-100/80 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold text-[15.5px] rounded-md shadow-xs cursor-pointer select-none transition-all hover:scale-[1.02] active:scale-95 outline-none ring-offset-1 focus:ring-2 focus:ring-slate-400 my-0.5 align-baseline"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="underline decoration-slate-400/50 decoration-1 underline-offset-2">{displayLabel}</span>
                          </button>
                        </Tooltip>
                      );
                    }

                    return (
                      <a 
                        href={href} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-blue-600 hover:text-blue-800 font-bold underline decoration-blue-300 underline-offset-2 whitespace-nowrap inline-flex items-center gap-0.5"
                      >
                        {children}
                        <ArrowUpRight className="w-3.5 h-3.5 inline shrink-0" />
                      </a>
                    );
                  },
                  code: ({ children, className }) => {
                    const inline = !className;
                    return inline ? (
                      <code className="bg-slate-100 text-pink-600 px-1.5 py-0.5 rounded text-xs font-mono dir-ltr inline-block">
                        {children}
                      </code>
                    ) : (
                      <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl overflow-x-auto text-[12.5px] font-mono my-4 dir-ltr text-left block">
                        <code>{children}</code>
                      </pre>
                    );
                  },
                }}
              >
                {preprocessMessageTextWithTimestamps(displayedText)}
              </ReactMarkdown>
            )}

              {/* YouTube Result Embed */}
              {embedVideoUrlToUse && (
                <div className="mt-5 mb-2 w-full rounded-[14px] overflow-hidden border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md">
                  <div className="flex items-center justify-between px-4 py-3 bg-[#F0F4F9] gap-3" dir="rtl">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="flex items-center justify-center shrink-0">
                        <img 
                          src="https://upload.wikimedia.org/wikipedia/commons/0/0b/YouTube_play_button_%282017%29.svg" 
                          alt="YouTube" 
                          className="w-[18px] h-auto object-contain" 
                        />
                      </div>
                      <div className="flex flex-col items-start min-w-0 text-right overflow-hidden">
                        <span className="text-[14px] font-medium text-slate-800 line-clamp-1 w-full truncate">{ytDetails?.title || "סרטון יוטיוב"}</span>
                        <span className="text-[12px] text-slate-500 w-full truncate mt-0.5">{ytDetails?.author_name || ""}</span>
                      </div>
                    </div>
                    <Tooltip text="תצוגה רחבה">
                      <button 
                        onClick={() => onVideoClick && onVideoClick(embedVideoUrlToUse, ytDetails?.title)}
                        className="flex items-center justify-center shrink-0 p-1.5 hover:bg-slate-200/50 text-slate-500 hover:text-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <Sidebar className="w-[18px] h-[18px]" strokeWidth={2} />
                      </button>
                    </Tooltip>
                  </div>
                  <div className="aspect-video w-full bg-black relative">
                    <iframe
                      src={`https://www.youtube.com/embed/${getYoutubeId(embedVideoUrlToUse)}?rel=0`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0 absolute inset-0"
                    />
                  </div>
                </div>
              )}

              {/* Text Generation Time Display (Without icon as requested) */}
              {!isUser && !message.isStreaming && (message.generationTimeMs || message.usage) && (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 pr-1 sm:pr-7 text-[11px] text-slate-500 font-mono" dir="rtl">
                  {message.generationTimeMs && <span>נוצר ב-{(message.generationTimeMs / 1000).toFixed(3)}s</span>}
                  {message.usage && (
                    <>
                      <span className="hidden sm:inline text-slate-300">|</span>
                      <span>{message.usage.totalTokens.toLocaleString()} טוקנים</span>
                      <span className="hidden sm:inline text-slate-200">/</span>
                      <span className="text-slate-900 font-bold">${message.usage.costUsd.toFixed(5)}</span>
                      <span className="text-slate-600 font-medium">(₪{message.usage.costIls.toFixed(4)})</span>
                    </>
                  )}
                </div>
              )}

              {/* Message Actions */}
              {!isUser && !message.isStreaming && (
                <div className="mt-4 flex items-center gap-1 text-slate-500 relative">
                  <div className="group relative">
                    <Tooltip text="עוד">
                      <button 
                        onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                    </Tooltip>
                    
                    <AnimatePresence>
                      {moreMenuOpen && (
                        <>
                          <div 
                            className="fixed inset-0 z-40" 
                            onClick={() => setMoreMenuOpen(false)} 
                          />
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute bottom-12 right-0 z-50 w-64 bg-white border border-slate-200 rounded-2xl p-2 font-sans overflow-hidden shadow-none"
                          >
                            <Tooltip text="פתיחת נושא זה כצ'אט נפרד" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group">
                                <Scissors className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600" />
                                <span className="text-[14.5px] font-medium text-slate-700">פיצול לשיחה חדשה</span>
                              </button>
                            </Tooltip>
                            <Tooltip text="הקראת התשובה בקול" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group">
                                <Volume2 className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600" />
                                <span className="text-[14.5px] font-medium text-slate-700">האזנה</span>
                              </button>
                            </Tooltip>
                            <Tooltip text="שמירת התשובה במסמך גוגל" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group">
                                <FileText className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600" />
                                <span className="text-[14.5px] font-medium text-slate-700">ייצוא ל-Docs</span>
                              </button>
                            </Tooltip>
                            <Tooltip text="כתיבת אימייל מהתשובה הזו" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group">
                                <Mail className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600" />
                                <span className="text-[14.5px] font-medium text-slate-700">יצירת טיוטה ב-Gmail</span>
                              </button>
                            </Tooltip>
                            <Tooltip text="דיווח למחלקת בטיחות" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group border-t border-slate-100 mt-1 pt-2">
                                <Flag className="w-4.5 h-4.5 text-slate-400 group-hover:text-slate-600" />
                                <span className="text-[14.5px] font-medium text-slate-700">דיווח על בעיה משפטית</span>
                              </button>
                            </Tooltip>
                            <Tooltip text="ראו איך המודל הגיע לתשובה" position="right">
                              <button className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-xl transition-colors text-right group">
                                <Sparkles className="w-4.5 h-4.5 text-indigo-400 group-hover:text-indigo-600" />
                                <span className="text-[14.5px] font-medium text-indigo-700">הצגת שלבי החשיבה</span>
                              </button>
                            </Tooltip>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>

                  <Tooltip text="העתקה">
                    <button 
                      onClick={handleCopy}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Copy className={`w-5 h-5 ${copied ? "text-slate-900" : "text-slate-600"}`} />
                    </button>
                  </Tooltip>

                  {/* Toast Notification for manual copy */}
                  {copied && createPortal(
                    <motion.div 
                      className="fixed bottom-6 right-6 bg-neutral-900/95 text-white px-5 py-2.5 rounded-full shadow-2xl flex items-center justify-center gap-2 z-[9999] text-[14px] font-bold tracking-tight dir-rtl backdrop-blur-md border border-white/5"
                      initial={{ opacity: 0, y: 30, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.95 }}
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    >
                      <span className="opacity-95">הועתק ללוח</span>
                    </motion.div>,
                    document.body
                  )}

                  <Tooltip text="תשובה מחדש">
                    <button 
                      onClick={onRegenerate}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCw className="w-5 h-5 text-slate-600" />
                    </button>
                  </Tooltip>

                  {/* Version Switcher */}
                  {message.versions && message.versions.length > 1 && (
                    <div className="flex items-center gap-1.5 ml-1 bg-slate-100/50 p-0.5 px-2 rounded-lg border border-slate-200/50">
                      <button 
                        disabled={(message.activeVersionIndex || 0) === 0}
                        onClick={() => onVersionChange?.(message.id, (message.activeVersionIndex || 0) - 1)}
                        className={`p-1 hover:text-slate-900 transition-colors ${(message.activeVersionIndex || 0) === 0 ? "text-slate-300 pointer-events-none" : "text-slate-500 cursor-pointer"}`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      
                      <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                        {(message.activeVersionIndex || 0) + 1} / {message.versions.length}
                      </span>
                      
                      <button 
                        disabled={(message.activeVersionIndex || 0) === message.versions.length - 1}
                        onClick={() => onVersionChange?.(message.id, (message.activeVersionIndex || 0) + 1)}
                        className={`p-1 hover:text-slate-900 transition-colors ${(message.activeVersionIndex || 0) === message.versions.length - 1 ? "text-slate-300 pointer-events-none" : "text-slate-500 cursor-pointer"}`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <Tooltip text="תשובה גרועה">
                    <button 
                      onClick={() => setVoted(voted === 'down' ? null : 'down')}
                      className={`p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer ${voted === 'down' ? "text-slate-900 bg-slate-100" : "text-slate-600"}`} 
                    >
                      <ThumbsDown className={`w-5 h-5 ${voted === 'down' ? 'fill-current' : 'fill-none'}`} />
                    </button>
                  </Tooltip>

                  <Tooltip text="תשובה טובה">
                    <motion.button 
                      whileTap={{ y: -4 }}
                      animate={voted === 'up' ? { y: [-2, -8, 0], scale: [1, 1.1, 1] } : {}}
                      transition={{ duration: 0.3 }}
                      onClick={() => setVoted(voted === 'up' ? null : 'up')}
                      className={`p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer ${voted === 'up' ? "text-slate-900 bg-slate-100" : "text-slate-600"}`} 
                    >
                      <ThumbsUp className={`w-5 h-5 ${voted === 'up' ? 'fill-current' : 'fill-none'}`} />
                    </motion.button>
                  </Tooltip>
                </div>
              )}

              {/* Citations & Source list precisely like Google Search Grounding results */}
              {chunks.length > 0 && (
                <div className="mt-8 pt-5 border-t border-slate-100">
                  {/* Web queries tag array */}
                  {searchQueries.length > 0 && (
                    <div className="flex flex-wrap gap-2 items-center mb-4">
                      <div className="flex items-center gap-1.5 px-2">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                        </svg>
                        <span className="text-[12px] font-bold text-slate-600">שאילתות Google Search:</span>
                      </div>
                      {searchQueries.map((query, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100/80 border border-slate-200/40 rounded-full px-3 py-1 font-semibold"
                        >
                          <div className="w-1.5 h-1.5 bg-slate-400 rounded-full shrink-0" />
                          {query}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Title of Citations */}
                  <div className="text-sm font-bold text-slate-500 mb-4 tracking-wide">
                    מקורות מבוססים מהאינטרנט שנמצאו:
                  </div>

                  {/* Grounding link card grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {chunks.map((chunk, index) => {
                      const title = chunk.web?.title || "מקור מידע באינטרנט";
                      const url = chunk.web?.uri;
                      const domain = getDomainFromChunk(chunk);
                      const displayDomain = domain || "Google Search";
                      return (
                        <div key={index} className="w-full">
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/60 bg-white hover:bg-slate-50 transition-all duration-150 group text-right overflow-hidden shadow-sm w-full h-full"
                            >
                          <div className="flex items-center gap-2.5 overflow-hidden text-right flex-1">
                            {domain ? (
                              <img
                                src={getFaviconUrl(domain)}
                                alt=""
                                className="w-7 h-7 rounded-full shrink-0 object-contain bg-white border border-slate-100 p-0.5 shadow-xs"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <FileText className="w-7 h-7 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0 pr-0.5 flex-1 w-full">
                              <span className="block text-[13.5px] font-bold text-slate-800 truncate w-full text-right">
                                {title}
                              </span>
                              <span className="block text-[10.5px] text-slate-400 font-semibold truncate font-mono text-right mt-0.5 w-full">
                                {displayDomain}
                              </span>
                            </div>
                          </div>
                          <div className="bg-slate-50 group-hover:bg-slate-100 border border-slate-200/50 rounded-full p-2 transition-colors text-slate-400 shrink-0 mr-1.5 flex items-center justify-center">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </div>
                        </a>
                    </div>
                  );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
    {/* Full Screen Image Modal */}
    {isFullScreen && fullScreenImage && createPortal(
      <div 
        className="fixed inset-0 z-[9999] bg-[#1a1a1a] flex flex-col pt-0 sm:pt-0 overflow-hidden select-none"
        dir="ltr"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-transparent">
          {/* Left side: Back arrow */}
          <button 
            onClick={() => setIsFullScreen(false)}
            className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer group"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          {/* Right side: Action icons */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button 
              onClick={() => handleShareImage(fullScreenImage)}
              className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer"
              title="Share"
            >
              <Share className="w-5 h-5" />
            </button>
            <button 
               onClick={() => handleCopyImage(fullScreenImage)}
               className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer"
               title="Copy"
            >
               <Copy className="w-5 h-5" />
            </button>
            <button 
              onClick={() => handleDownloadImage(fullScreenImage, "download.png")}
              className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer"
              title="Download"
            >
              <Download className="w-5 h-5" />
            </button>
            
            <div className="w-[1px] h-6 bg-white/20 mx-1 hidden sm:block"></div>
            
            <button className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-wait disabled:opacity-30" disabled>
              <Undo className="w-5 h-5" />
            </button>
            <button className="p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-wait disabled:opacity-30" disabled>
              <Redo className="w-5 h-5" />
            </button>
            
            <button 
              onClick={() => setIsFullScreen(false)}
              className="ml-2 bg-white text-black font-bold px-6 py-2 rounded-full hover:bg-slate-100 active:scale-95 transition-all text-sm cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>

        {/* Centered Image Container */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-20 relative">
          <img 
             src={fullScreenImage} 
             alt="Full View" 
             className="max-w-full max-h-full object-contain shadow-2xl rounded-sm"
          />
        </div>
      </div>,
      document.body
    )}
    </>
  );
});
