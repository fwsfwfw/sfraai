import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, User, Info, MessageSquare, ChevronDown, Check, Key, Eye, EyeOff, Coins } from 'lucide-react';
import { PersonalSettings, User as UserType } from '../types';

interface PersonalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType;
  onSave: (settings: PersonalSettings) => void;
  totalCostUsd?: number;
}

const authorities = [
  { id: 'mizrach', name: 'עדות המזרח', desc: 'פסקי הרב עובדיה יוסף והרבנים הספרדים' },
  { id: 'sefard', name: 'ספרד', desc: 'מנהגי בני ארץ ישראל ופסקי הבית יוסף' },
  { id: 'ashkenaz', name: 'אשכנז', desc: 'פסקי הרמ"א והמשנה ברורה' },
  { id: 'yemen', name: 'תימנים', desc: 'פסקי השרע"בי והרב קאפח' },
  { id: 'chabad', name: 'חב"ד', desc: 'פסקי אדמו"ר הזקן והרבי מלובביץ\'' },
  { id: 'neutral', name: 'כללי / נייטרלי', desc: 'שקלול של מגוון דעות ללא העדפה' }
];

export const PersonalSettingsModal: React.FC<PersonalSettingsModalProps> = ({ isOpen, onClose, user, onSave, totalCostUsd = 0 }) => {
  const [settings, setSettings] = useState<PersonalSettings>(user.personalSettings || {
    aboutMe: '',
    halakhicAuthority: 'neutral',
    customInstructions: '',
    apiKey: ''
  });

  React.useEffect(() => {
    if (isOpen) {
      setSettings(user.personalSettings || {
        aboutMe: '',
        halakhicAuthority: 'neutral',
        customInstructions: '',
        apiKey: ''
      });
    }
  }, [isOpen, user.personalSettings]);

  const [isAuthorityOpen, setIsAuthorityOpen] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" dir="rtl">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-8 py-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
            <div className="flex items-center gap-6">
              <div className="shrink-0">
                <img 
                  src="https://i.ibb.co/MrQ7rVW/Generated-Image-May-26-2026-11-53-PM-remove-bg-preview.png"
                  className="w-24 h-24 object-contain"
                  alt="Sefra"
                />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-slate-900 leading-tight">התאם אישית את ספרא AI</h2>
                <p className="text-slate-500 text-[14px] font-medium max-w-md">הגדר איך ספרא צריך להתייחס אליך ואיך לגבש תשובות לשאלותיך</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 transition text-slate-400">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
            {/* About Me */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-slate-800">
                <User className="w-4 h-4" />
                <h3 className="font-bold text-[15px]">מה היית רוצה שספרא ידע עליך כדי לספק תשובה טובה יותר?</h3>
              </div>
              <textarea
                value={settings.aboutMe}
                onChange={(e) => setSettings({ ...settings, aboutMe: e.target.value })}
                placeholder="למשל: אני לומד בישיבה גבוהה, אני מחפש תשובות קצרות וברורות, אני מתעניין בעיקר בפנימיות התורה..."
                className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[14px] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium leading-relaxed resize-none"
              />
            </section>

            {/* Halakhic Authority */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-slate-800">
                <Info className="w-4 h-4" />
                <h3 className="font-bold text-[15px]">לפי איזו מסורת/פסיקה היית רוצה שה-AI ישיב?</h3>
              </div>
              <div className="relative">
                <button
                  onClick={() => setIsAuthorityOpen(!isAuthorityOpen)}
                  className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-[12px]">
                       {authorities.find(a => a.id === settings.halakhicAuthority)?.name[0]}
                    </div>
                    <div className="text-right">
                      <span className="block font-bold text-slate-800 text-[14px]">
                        {authorities.find(a => a.id === settings.halakhicAuthority)?.name}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {authorities.find(a => a.id === settings.halakhicAuthority)?.desc}
                      </span>
                    </div>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${isAuthorityOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {isAuthorityOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full right-0 left-0 mt-2 bg-white border border-slate-100 rounded-[20px] shadow-xl z-20 overflow-hidden divide-y divide-slate-50"
                    >
                      {authorities.map((auth) => (
                        <button
                          key={auth.id}
                          onClick={() => {
                            setSettings({ ...settings, halakhicAuthority: auth.id });
                            setIsAuthorityOpen(false);
                          }}
                          className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition"
                        >
                          <div className="text-right">
                            <span className="block font-bold text-slate-800 text-[14px]">{auth.name}</span>
                            <span className="block text-[11px] text-slate-400">{auth.desc}</span>
                          </div>
                          {settings.halakhicAuthority === auth.id && <Check className="w-4 h-4 text-emerald-500" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Custom Instructions */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-slate-800">
                <MessageSquare className="w-4 h-4" />
                <h3 className="font-bold text-[15px]">הנחיות נוספות ל-AI</h3>
              </div>
              <textarea
                value={settings.customInstructions}
                onChange={(e) => setSettings({ ...settings, customInstructions: e.target.value })}
                placeholder="הנחיות שיוצמדו לכל שאלה שלך (למשל: תמיד תביא מקור משפת אמת, תכתוב בשפה פשוטה...)"
                className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[14px] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium leading-relaxed resize-none"
              />
            </section>

            {/* API Key */}
            <section className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-[24px] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-800">
                    <Coins className="w-4 h-4" />
                    <h3 className="font-bold text-[15px]">שימוש ועלויות API</h3>
                  </div>
                  <div className="text-left" dir="ltr">
                    <span className="text-slate-800 font-mono font-bold text-lg">${totalCostUsd.toFixed(4)}</span>
                    <span className="text-slate-400 text-xs ml-1 font-medium">TOTAL USD</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">עלות כוללת בש״ח</span>
                    <span className="text-lg font-black text-slate-800">₪{(totalCostUsd * 3.7).toFixed(2)}</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">שער המרה</span>
                    <span className="text-lg font-black text-slate-800">3.70</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed text-center px-4">
                  הנתונים מבוססים על הערכת צריכה של מודל Flash. המחיר הסופי עשוי להשתנות בהתאם למחירון של Google Cloud Platform.
                </p>
              </div>

              <div className="flex items-center gap-2 text-slate-800">
                <Key className="w-4 h-4" />
                <h3 className="font-bold text-[15px]">מפתח API אישי הגדרת Gemini API Key</h3>
              </div>
              <p className="text-[12px] text-slate-500 font-medium">הזן את מפתח ה-API האישי שלך מ-Google AI Studio. המפתח יישמר מקומית בדפדפן שלך ולא בשרת.</p>
              <div className="relative">
                <input
                  type={showApiKey ? "text" : "password"}
                  name="geminiApiKey"
                  id="geminiApiKey"
                  autoComplete="new-password"
                  value={settings.apiKey || ''}
                  onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 pr-12 text-[14px] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-4">
             <button 
               onClick={onClose}
               className="px-6 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition text-[14px]"
             >
               ביטול
             </button>
             <button 
               onClick={() => {
                 onSave(settings);
                 onClose();
               }}
               className="px-10 py-2.5 rounded-xl font-bold bg-black text-white hover:bg-slate-800 transition text-[14px]"
             >
               שמור שינויים
             </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
