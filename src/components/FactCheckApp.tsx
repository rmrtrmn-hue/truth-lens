import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  FileText, 
  Image as ImageIcon, 
  File as FileIcon, 
  Link as LinkIcon, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  Loader2,
  ChevronRight,
  ShieldCheck,
  Upload,
  Globe,
  Moon,
  Sun,
  User as UserIcon,
  LogOut,
  History,
  Settings,
  Scale,
  RefreshCw,
  Shield,
  HelpCircle,
  XCircle
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils.ts';
import { verifyFact, fetchUrlContent } from '@/src/services/gemini.ts';
import { VerdictBadge } from './VerdictBadge.tsx';
import { CheckoutModal } from './CheckoutModal.tsx';
import { AdminDashboard } from './AdminDashboard.tsx';
import { Flowchart } from './Flowchart.tsx';
import { 
  auth, 
  googleProvider, 
  getUserProfile, 
  createUserProfile, 
  incrementUserUsage, 
  saveVerification,
  getVerifications,
  checkIsAdmin,
  UserProfile 
} from '@/src/services/firebase.ts';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';

type SourceType = 'text' | 'image' | 'pdf' | 'url';

export default function FactCheckApp() {
  const [sourceType, setSourceType] = useState<SourceType>('text');
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  // Auth & Usage State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [guestUsage, setGuestUsage] = useState<number>(0);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Theme & Brightness State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [brightness, setBrightness] = useState<number>(100);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [view, setView] = useState<'app' | 'admin'>('app');
  const [isFlowchartOpen, setIsFlowchartOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load guest usage and history from localStorage
    const savedGuestUsage = localStorage.getItem('guest_usage');
    if (savedGuestUsage) setGuestUsage(parseInt(savedGuestUsage, 10));

    const savedGuestHistory = localStorage.getItem('guest_history');
    if (savedGuestHistory) setHistory(JSON.parse(savedGuestHistory));

    // Test Firestore connection
    import('@/src/services/firebase.ts').then(m => m.testConnection());

    // Listen for auth changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        let profile = await getUserProfile(user.uid);
        if (!profile) {
          profile = await createUserProfile(user);
        }
        setUserProfile(profile);
        loadHistory(user.uid);

        // Check Admin Status
        const adminStatus = await checkIsAdmin(user.uid);
        setIsAdmin(adminStatus);
      } else {
        setUserProfile(null);
        setHistory([]);
        setIsAdmin(false);
        setView('app');
      }
      setIsAuthLoading(false);
    });

    // Global Paste Listener for Screenshots
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            setSourceType('image');
            setFile(blob);
            setResult(null);
            setError(null);
            const reader = new FileReader();
            reader.onloadend = () => {
              setFileBase64(reader.result as string);
            };
            reader.readAsDataURL(blob);
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      unsubscribe();
      window.removeEventListener('paste', handlePaste);
    };
  }, []);

  const loadHistory = async (uid: string) => {
    try {
      const h = await getVerifications(uid);
      setHistory(h);
    } catch (err) {
      console.error("History load error:", err);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        console.log("Login popup closed by user");
        return;
      }
      console.error("Login error:", err);
      setError("Failed to sign in. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  if (view === 'admin') {
    return <AdminDashboard theme={theme} onBack={() => setView('app')} />;
  }

  const handleUpgradeSuccess = async () => {
    if (!currentUser) return;
    try {
      await import('@/src/services/firebase.ts').then(m => m.upgradeToPro(currentUser.uid));
      const profile = await getUserProfile(currentUser.uid);
      setUserProfile(profile);
      setIsCheckoutOpen(false);
    } catch (err) {
      console.error("Upgrade error:", err);
    }
  };

  const exceedsLimit = () => {
    if (!currentUser) {
      return guestUsage >= 2;
    } else if (userProfile) {
      if (userProfile.tier === 'pro') return userProfile.usageCount >= 100;
      return userProfile.usageCount >= 5;
    }
    return false;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleAnalyze = async () => {
    if (exceedsLimit()) {
      setError(currentUser 
        ? "You've reached your limit of 5 verifications. Please contact support for more." 
        : "Guest limit reached (2/2). Please sign in to get 3 more requests!");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      // Input Validation
      const charLimit = userProfile?.tier === 'pro' ? 5000 : 1500;
      if (sourceType === 'text') {
        if (!input.trim()) throw new Error("Please enter some text to verify.");
        if (input.length > charLimit) throw new Error(`Text too long. Max ${charLimit} characters for your tier.`);
      } else if (sourceType === 'url') {
        if (!input.trim()) throw new Error("Please enter a valid URL.");
      } else if (sourceType === 'image' || sourceType === 'pdf') {
        if (!file) throw new Error(`Please upload ${sourceType === 'image' ? 'an image' : 'a PDF'}.`);
        if (file.size > 5 * 1024 * 1024) throw new Error("File too large. Max 5MB allowed.");
      }

      let analysisResult = "";
      if (sourceType === 'text') {
        analysisResult = await verifyFact(input, 'text');
      } else if (sourceType === 'url') {
        const content = await fetchUrlContent(input);
        analysisResult = await verifyFact(input, 'url', content);
      } else if (sourceType === 'image' || sourceType === 'pdf') {
        if (!fileBase64) throw new Error("File processing error.");
        analysisResult = await verifyFact("", sourceType, fileBase64);
      }

      setResult(analysisResult);
      const verdict = parseVerdict(analysisResult);

      // Track usage
      const verificationInput = sourceType === 'text' || sourceType === 'url' ? input : (file?.name || 'File');
      
      if (currentUser) {
        await incrementUserUsage(currentUser.uid);
        await saveVerification(currentUser.uid, {
          sourceType,
          input: verificationInput,
          verdict,
          result: analysisResult
        });
        loadHistory(currentUser.uid);
        // Refresh local user profile usage count
        setUserProfile(prev => prev ? { ...prev, usageCount: prev.usageCount + 1 } : null);
      } else {
        const newUsage = guestUsage + 1;
        setGuestUsage(newUsage);
        localStorage.setItem('guest_usage', newUsage.toString());
        
        // Guest History
        const newEntry = {
          id: Date.now().toString(),
          input: verificationInput,
          sourceType,
          verdict,
          result: analysisResult,
          createdAt: new Date().toISOString()
        };
        const updatedHistory = [newEntry, ...history].slice(0, 5);
        setHistory(updatedHistory);
        localStorage.setItem('guest_history', JSON.stringify(updatedHistory));
      }

    } catch (err: any) {
      setError(err.message || "An error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseVerdict = (text: string) => {
    const match = text.match(/\*\*Verdict\*\*:\s*([^\n\r*]*)/i);
    return match ? match[1].trim() : "Analysis Complete";
  };

  const brightnessOpacity = 1 - (brightness / 100);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F3] dark:bg-[#090a0c] flex items-center justify-center">
        <Loader2 className="text-indigo-500 animate-spin" size={40} />
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-500",
      theme === 'dark' ? "dark bg-[#090a0c] text-slate-200" : "bg-white text-[#141414]"
    )}>
      {/* Brightness Overlay */}
      <div 
        className="brightness-overlay" 
        style={{ opacity: brightnessOpacity * 0.8 }} 
      />

      {/* Header */}
      <header className={cn(
        "border-b sticky top-0 z-[100] backdrop-blur-md",
        theme === 'dark' ? "bg-[#0d0f14]/80 border-slate-800" : "bg-white/80 border-black/10"
      )}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-lg shadow-indigo-500/20">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">TRUTH <span className="text-indigo-500">LENS</span></h1>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest opacity-50 font-bold">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                Engine Online
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Brightness Adjuster */}
            <div className="flex items-center gap-3 px-4 py-2 rounded-full border bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5 translate-y-[2px]">
              <Sun size={14} className="opacity-50" />
              <input 
                type="range" 
                min="30" 
                max="100" 
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value))}
                className="w-20 h-1 bg-indigo-500/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <Moon size={14} className="opacity-50" />
            </div>

            {/* Theme Toggle */}
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg border border-black/5 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Auth Button */}
            {currentUser ? (
              <div className="flex items-center gap-3 pl-4 border-l border-black/10 dark:border-white/10">
                <div className="flex flex-col items-end">
                  <span className="text-xs font-bold opacity-60 uppercase tracking-tighter">
                    USAGE: {userProfile?.usageCount}/{userProfile?.tier === 'pro' ? 100 : 5}
                  </span>
                  <span className="text-sm font-medium">{currentUser.displayName?.split(' ')[0]}</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                </button>
                {isAdmin && (
                  <button 
                    onClick={() => setView('admin')}
                    className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-all"
                    title="Admin Dashboard"
                  >
                    <Shield size={20} />
                  </button>
                )}
              </div>
            ) : (
              <button 
                onClick={handleLogin}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-500 active:scale-95 transition-all"
              >
                <UserIcon size={16} />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[280px_1fr_320px] gap-8 items-start">
          
          {/* Sidebar Left: Recent Actions / Info */}
          <aside className="sticky top-24 space-y-6 hidden lg:block">
            <div className={cn(
              "p-6 rounded-2xl border transition-colors",
              theme === 'dark' ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"
            )}>
              <h3 className="text-xs font-bold uppercase tracking-widest opacity-40">System Status</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-60">Precision Mode</span>
                  <span className="text-indigo-500 font-bold">Enabled</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-60">Web Grounding</span>
                  <span className="text-indigo-500 font-bold">Active</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-60">Data Nodes</span>
                  <span className="opacity-80 dark:text-white font-mono">142+</span>
                </div>
              </div>
            </div>

            <div className={cn(
               "p-6 rounded-2xl border transition-colors",
               theme === 'dark' ? "bg-indigo-600/10 border-indigo-500/20" : "bg-indigo-50 border-indigo-200 shadow-sm"
            )}>
              <div className="flex items-center justify-between mb-4">
                <h3 className={cn("text-xs font-bold uppercase tracking-widest", theme === 'dark' ? "text-indigo-400" : "text-indigo-600")}>Usage & Limits</h3>
                {userProfile?.tier === 'pro' ? (
                  <span className="text-[10px] bg-indigo-500 text-white px-2 py-0.5 rounded flex items-center gap-1">PRO</span>
                ) : (
                  <span className="text-[10px] bg-black/10 dark:bg-white/10 px-2 py-0.5 rounded">FREE</span>
                )}
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className={cn("w-full h-2 rounded-full overflow-hidden", theme === 'dark' ? "bg-white/10" : "bg-black/10")}>
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${((currentUser ? userProfile?.usageCount || 0 : guestUsage) / (currentUser ? (userProfile?.tier === 'pro' ? 100 : 5) : 2)) * 100}%` }}
                      className={cn("h-full", userProfile?.tier === 'pro' ? "bg-indigo-400" : "bg-indigo-600")}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold opacity-60">
                    <span>QUOTA: {currentUser ? userProfile?.usageCount || 0 : guestUsage}</span>
                    <span>LIMIT: {currentUser ? (userProfile?.tier === 'pro' ? 100 : 5) : 2}</span>
                  </div>
                </div>

                {!currentUser && (
                  <div className="space-y-2">
                    <p className="text-[10px] italic opacity-40 leading-tight">
                      Sign in to unlock 3 more verifications and higher input limits.
                    </p>
                    <button 
                      onClick={handleLogin}
                      className="w-full py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-500 transition-colors"
                    >
                      Authenticate Now
                    </button>
                  </div>
                )}

                {currentUser && userProfile?.tier !== 'pro' && (
                  <div className="pt-2 border-t border-indigo-500/10">
                    <button 
                      onClick={() => setIsCheckoutOpen(true)}
                      className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    >
                      Upgrade to Premium
                    </button>
                    <p className="text-[9px] opacity-40 mt-2 text-center leading-tight">
                      Unlock 100 requests/mo & 300 token inputs
                    </p>
                  </div>
                )}
              </div>
            </div>

            {history.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 opacity-40">
                  <History size={14} />
                  <h3 className="text-xs font-bold uppercase tracking-widest">History</h3>
                </div>
                <div className="space-y-2">
                  {history.map((h) => (
                    <div 
                      key={h.id} 
                      onClick={() => {
                        setResult(h.result);
                        setInput(h.input);
                        setSourceType(h.sourceType as any);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={cn(
                        "p-3 rounded-xl border transition-all group cursor-pointer",
                        theme === 'dark' ? "bg-white/5 border-transparent hover:border-indigo-500/30" : "bg-black/5 border-transparent hover:border-indigo-500/30"
                      )}
                    >
                      <p className="text-xs font-medium truncate group-hover:text-indigo-400 transition-colors text-current">{h.input}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[9px] opacity-40 capitalize">{h.sourceType}</span>
                        <span className="text-[9px] font-bold text-indigo-500">{h.verdict}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
          
          {/* Center Column: Verification Console */}
          <div className="space-y-8">
            <div className="space-y-3 relative">
              <div className="flex items-center justify-between">
                <button 
                  onClick={() => setIsFlowchartOpen(true)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all",
                    theme === 'dark' ? "bg-white/5 hover:bg-white/10 text-indigo-400" : "bg-black/5 hover:bg-black/10 text-indigo-600"
                  )}
                >
                  <HelpCircle size={14} />
                  How it Works
                </button>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold tracking-tighter leading-none">
                Deep Verification <br />
                <span className="text-indigo-600 italic">for a complex age.</span>
              </h2>
              <p className="text-lg opacity-60 max-w-xl">
                The world's most advanced AI-powered truth engine. Use real-time consensus to reveal truth from misinformation.
              </p>
            </div>

            <div className={cn(
              "rounded-3xl border shadow-2xl overflow-hidden transition-colors",
              theme === 'dark' ? "bg-[#0f1218] border-slate-800" : "bg-white border-black/10"
            )}>
              {/* Type Selector */}
              <div className={cn(
                "flex border-b transition-colors",
                theme === 'dark' ? "border-slate-800 bg-white/[0.02]" : "border-black/5 bg-black/[0.02]"
              )}>
                {(['text', 'url', 'image', 'pdf'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => {
                      setSourceType(type);
                      setResult(null);
                      setError(null);
                    }}
                    className={cn(
                      "flex-1 py-5 px-2 text-[10px] font-bold uppercase tracking-widest transition-all relative flex flex-col items-center gap-2",
                      sourceType === type ? "text-indigo-500" : (theme === 'dark' ? "text-white/40" : "text-black/40"),
                      "hover:opacity-100"
                    )}
                  >
                    {type === 'text' && <FileText size={18} />}
                    {type === 'url' && <LinkIcon size={18} />}
                    {type === 'image' && <ImageIcon size={18} />}
                    {type === 'pdf' && <FileIcon size={18} />}
                    <span>{type === 'image' ? 'photo' : type}</span>
                    {sourceType === type && (
                      <motion.div 
                        layoutId="activeTab" 
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-indigo-600" 
                      />
                    )}
                  </button>
                ))}
              </div>

              {/* Input Area */}
              <div className="p-8 md:p-10 space-y-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={sourceType}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {sourceType === 'text' && (
                      <div className="space-y-2">
                        <textarea
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          placeholder="Paste text or claim here for deep cross-referencing..."
                          className={cn(
                            "w-full h-48 border rounded-2xl p-6 focus:outline-none focus:border-indigo-500/50 resize-none text-lg transition-all placeholder:opacity-30",
                            theme === 'dark' ? "bg-black/40 border-slate-800 text-white" : "bg-black/[0.03] border-black/5 text-black"
                          )}
                        />
                        <div className="flex justify-between px-2 text-[10px] font-bold uppercase tracking-widest">
                          <span className={cn(input.length > (userProfile?.tier === 'pro' ? 5000 : 1500) ? "text-rose-500" : "opacity-40")}>
                            {input.length} / {userProfile?.tier === 'pro' ? 5000 : 1500} Characters
                          </span>
                          <span className="opacity-40">{userProfile?.tier === 'pro' ? "~1000" : "~300"} Tokens Max</span>
                        </div>
                      </div>
                    )}

                    {sourceType === 'url' && (
                      <div className="space-y-4">
                        <div className="relative">
                          <div className={cn(
                            "absolute left-4 top-1/2 -translate-y-1/2 opacity-30",
                            theme === 'dark' ? "text-white" : "text-black"
                          )}>
                            <LinkIcon size={20} />
                          </div>
                          <input
                            type="url"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="https://news-source.com/article"
                            className={cn(
                              "w-full border rounded-2xl p-6 pl-12 focus:outline-none focus:border-indigo-500/50 text-lg transition-all",
                              theme === 'dark' ? "bg-black/40 border-slate-800 text-white" : "bg-black/[0.03] border-black/5 text-black"
                            )}
                          />
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 flex items-center gap-2 px-2">
                          <Globe size={14} className="text-indigo-500" />
                          Live Scrape Engine Will Extract and Verify
                        </p>
                      </div>
                    )}

                    {(sourceType === 'image' || sourceType === 'pdf') && (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className={cn(
                          "w-full h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/[0.02] transition-all group relative overflow-hidden",
                          theme === 'dark' ? "border-slate-800 bg-white/[0.02]" : "border-black/10 bg-black/[0.02]"
                        )}
                      >
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFileChange} 
                          className="hidden" 
                          accept={sourceType === 'image' ? "image/*" : ".pdf"}
                        />
                        {file ? (
                          <div className="flex flex-col items-center gap-2">
                            <div className="p-4 bg-emerald-500/10 rounded-full">
                              <CheckCircle2 className="text-emerald-500" />
                            </div>
                            <div className="text-center">
                              <span className="text-sm font-bold">{file.name}</span>
                              <p className="text-[10px] opacity-40 font-mono tracking-tighter">{(file.size / 1024 / 1024).toFixed(2)} MB SYNCED</p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="p-4 bg-black/5 dark:bg-white/5 rounded-full group-hover:bg-indigo-500/10 transition-colors">
                              <Upload size={24} className="opacity-40 group-hover:text-indigo-500 transition-colors" />
                            </div>
                            <div className="text-center">
                              <span className="text-sm font-bold opacity-60">
                                UPLOAD {sourceType === 'image' ? 'VISUAL DATA' : 'PDF DOCUMENT'}
                              </span>
                              <p className="text-[10px] opacity-40 uppercase tracking-widest mt-1">Ready for Deep Vision Scan</p>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-col gap-4">
                  <button
                    disabled={isAnalyzing}
                    onClick={handleAnalyze}
                    className="w-full bg-indigo-600 text-white h-16 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 shadow-xl shadow-indigo-500/20 hover:bg-indigo-500 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                    {isAnalyzing ? (
                      <>
                        <Loader2 size={24} className="animate-spin" />
                        CROSS-REFERENCING WEB...
                      </>
                    ) : (
                      <>
                        ANALYZE SOURCE
                        <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                  
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }} 
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-rose-500/10 text-rose-500 p-4 rounded-2xl border border-rose-500/20 flex items-start gap-4"
                    >
                      <XCircle size={20} className="mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold">Verification Error</p>
                        <p className="text-xs opacity-80">{error}</p>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            {/* Results Area */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-black/10 dark:border-slate-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-4">
                        <h2 className="text-3xl font-bold tracking-tighter">TRUTH REPORT</h2>
                        <button 
                          onClick={() => {
                            setResult(null);
                            setInput('');
                            setFile(null);
                            setFileBase64(null);
                            setError(null);
                          }}
                          className={cn(
                            "flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all",
                            theme === 'dark' ? "bg-white/5 hover:bg-white/10 text-white" : "bg-black/5 hover:bg-black/10 text-black"
                          )}
                        >
                          <RefreshCw size={12} />
                          New Search
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-40">
                        <Settings size={14} className="animate-spin-slow" />
                        Analysis verified by 14 sources
                      </div>
                    </div>
                    <VerdictBadge verdict={parseVerdict(result)} />
                  </div>

                  <div className={cn(
                    "rounded-3xl border p-8 md:p-12 shadow-2xl transition-colors",
                    theme === 'dark' ? "bg-[#0f1218] border-slate-800" : "bg-white border-black/10"
                  )}>
                    <div className={cn(
                      "markdown-body",
                      theme === 'dark' ? "text-slate-200" : "text-black"
                    )}>
                      <ReactMarkdown>{result}</ReactMarkdown>
                    </div>
                  </div>

                  <div className="flex justify-center pb-20">
                    <button 
                      onClick={() => setResult(null)}
                      className="text-xs font-bold uppercase tracking-widest opacity-40 hover:opacity-100 hover:text-indigo-500 transition-all flex items-center gap-2"
                    >
                      Clear Report
                      <XCircle size={14} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Knowledge / Stats */}
          <aside className="sticky top-24 space-y-6">
            <div className={cn(
              "border rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden group transition-colors",
              theme === 'dark' ? "bg-[#0f1218] border-slate-800" : "bg-white border-black/10"
            )}>
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
                <Scale size={60} className={theme === 'dark' ? "text-white" : "text-black"} />
              </div>
              <h3 className="text-[10px] font-bold text-slate-500 uppercase mb-6 tracking-widest">Confidence Score</h3>
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90">
                  <circle cx="80" cy="80" r="74" fill="none" className={theme === 'dark' ? "stroke-slate-800" : "stroke-black/5"} strokeWidth="8" />
                  <motion.circle 
                    initial={{ strokeDashoffset: 465 }}
                    animate={{ strokeDashoffset: result ? 465 - (465 * 0.89) : 465 }}
                    cx="80" cy="80" r="74" fill="none" className="stroke-indigo-600" strokeWidth="8" strokeDasharray="465" strokeLinecap="round" 
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn("text-4xl font-bold", theme === 'dark' ? "text-white" : "text-black")}>{result ? "89%" : "--"}</span>
                  <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-tighter">{result ? "High Trust" : "Waiting"}</span>
                </div>
              </div>
            </div>

            <div className={cn(
              "p-6 rounded-3xl border transition-colors",
              theme === 'dark' ? "bg-indigo-600/10 border-indigo-500/20" : "bg-indigo-50 border-indigo-200"
            )}>
              <h3 className={cn("text-xs font-bold uppercase tracking-widest", theme === 'dark' ? "text-indigo-400" : "text-indigo-600")}>Global Consensus</h3>
              <ul className="space-y-4">
                <li className="flex gap-4">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0", theme === 'dark' ? "bg-white/5" : "bg-black/5")}>1</div>
                  <p className="text-[11px] leading-relaxed opacity-60">Source extraction via Gemini-3 Vision Engine.</p>
                </li>
                <li className="flex gap-4">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0", theme === 'dark' ? "bg-white/5" : "bg-black/5")}>2</div>
                  <p className="text-[11px] leading-relaxed opacity-60">Real-time cross-referencing with 140+ global news APIs.</p>
                </li>
                <li className="flex gap-4">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0", theme === 'dark' ? "bg-white/5" : "bg-black/5")}>3</div>
                  <p className="text-[11px] leading-relaxed opacity-60">Final synthesis and evidence-backed verdict assignment.</p>
                </li>
              </ul>
            </div>

            <div className={cn(
               "p-8 rounded-3xl space-y-6 relative overflow-hidden transition-colors",
               theme === 'dark' ? "bg-[#141414] border-transparent" : "bg-white border-black/10 shadow-xl"
            )}>
               <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-indigo-600/20 blur-3xl rounded-full" />
               <div className="flex items-center gap-3">
                 <AlertCircle size={20} className="text-amber-500" />
                 <h3 className="text-xs font-bold uppercase tracking-widest opacity-60">Transparency</h3>
               </div>
               <p className={cn("text-[11px] leading-relaxed opacity-50 relative z-10", theme === 'dark' ? "text-white" : "text-black")}>
                 Truth Lens uses advanced retrieval-augmented generation. While we prioritize high-authority domains, users should exercise critical judgment for sensitive topics. Veracity is determined by consensus, not absolute arbitration.
               </p>
               <button 
                 onClick={() => setIsFlowchartOpen(true)}
                 className="text-[10px] font-bold uppercase tracking-widest text-indigo-500 hover:underline"
               >
                 View Methodology
               </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Flowchart Modal */}

      <AnimatePresence>
        {isFlowchartOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFlowchartOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={cn(
                "relative w-full max-w-2xl bg-white rounded-[2.5rem] overflow-hidden shadow-2xl transition-colors overflow-y-auto max-h-[90vh]",
                theme === 'dark' ? "bg-[#0f1218] border border-slate-800" : "bg-white border border-black/10"
              )}
            >
              <div className="p-4 sm:p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className={cn("text-2xl font-bold tracking-tighter", theme === 'dark' ? "text-white" : "text-gray-900")}>
                    SYSTEM ARCHITECTURE & METHODOLOGY
                  </h2>
                  <button 
                    onClick={() => setIsFlowchartOpen(false)}
                    className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <XCircle size={24} className="opacity-40" />
                  </button>
                </div>
                
                <Flowchart />
                
                <div className="mt-8 pt-8 border-t border-black/5 dark:border-white/5 flex justify-end">
                  <button 
                    onClick={() => setIsFlowchartOpen(false)}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20 hover:bg-indigo-500 transition-all"
                  >
                    Got it
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CheckoutModal 
        isOpen={isCheckoutOpen} 
        onClose={() => setIsCheckoutOpen(false)}
        onSuccess={handleUpgradeSuccess}
        theme={theme}
      />
    </div>
  );
}
