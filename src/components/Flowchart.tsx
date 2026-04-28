import React from 'react';
import { motion } from 'motion/react';
import { 
  Rocket, 
  FileText, 
  User, 
  Lock, 
  Globe, 
  Bug, 
  Type, 
  Cpu, 
  Gauge, 
  Database, 
  Monitor, 
  Flag,
  ArrowDown
} from 'lucide-react';

const NeonShape = ({ 
  type, 
  color = 'blue', 
  icon: Icon, 
  title, 
  subtitle, 
  className = "" 
}: { 
  type: 'terminal' | 'process' | 'decision' | 'io' | 'special', 
  color?: 'green' | 'blue' | 'red' | 'emerald',
  icon?: any,
  title: string,
  subtitle?: string,
  className?: string 
}) => {
  const colors = {
    green: {
      border: 'border-emerald-400/50',
      shadow: 'shadow-[0_0_15px_rgba(52,211,153,0.3)]',
      text: 'text-emerald-400',
      bg: 'bg-emerald-400/10'
    },
    blue: {
      border: 'border-blue-400/50',
      shadow: 'shadow-[0_0_15px_rgba(96,165,250,0.3)]',
      text: 'text-blue-400',
      bg: 'bg-blue-400/10'
    },
    red: {
      border: 'border-rose-400/50',
      shadow: 'shadow-[0_0_15px_rgba(251,113,133,0.3)]',
      text: 'text-rose-400',
      bg: 'bg-rose-400/10'
    },
    emerald: {
      border: 'border-emerald-500/80',
      shadow: 'shadow-[0_0_20px_rgba(16,185,129,0.4)]',
      text: 'text-emerald-300',
      bg: 'bg-emerald-950/40'
    }
  };

  const c = colors[color as keyof typeof colors];

  if (type === 'terminal') {
    return (
      <div className={`flex items-center gap-4 px-8 py-3 rounded-full border-2 ${c.border} ${c.bg} ${c.shadow} ${className}`}>
        {Icon && <Icon className={c.text} size={20} />}
        <div className="flex flex-col">
          <span className={`text-[10px] font-black uppercase tracking-widest ${c.text}`}>{title}</span>
          {subtitle && <span className="text-[9px] text-white/60 leading-none">{subtitle}</span>}
        </div>
      </div>
    );
  }

  if (type === 'io') {
    return (
      <div 
        style={{ transform: 'skew(-15deg)' }}
        className={`flex items-center gap-4 px-4 sm:px-8 py-4 border-2 ${c.border} ${c.bg} ${c.shadow} ${className}`}
      >
        <div style={{ transform: 'skew(15deg)' }} className="flex items-center gap-4">
          {Icon && <Icon className={c.text} size={24} />}
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white uppercase tracking-tight">{title}</span>
            {subtitle && <span className="text-[10px] text-white/60 leading-tight">{subtitle}</span>}
          </div>
        </div>
      </div>
    );
  }

  if (type === 'decision') {
    return (
      <div className="relative group">
        <div className={`w-36 h-36 border-2 ${c.border} ${c.bg} ${c.shadow} rotate-45 flex items-center justify-center`}>
          <div className="-rotate-45 flex flex-col items-center text-center p-2">
            {Icon && <Icon className={c.text} size={24} className="mb-1" />}
            <span className="text-xs font-bold text-white leading-tight">{title}</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'process') {
    return (
      <div className={`flex items-center gap-4 px-6 py-4 rounded-xl border-2 ${c.border} ${c.bg} ${c.shadow} w-full max-w-[280px] sm:w-72 ${className}`}>
        {Icon && <Icon className={c.text} size={28} />}
        <div className="flex flex-col">
          <span className="text-sm font-bold text-white uppercase tracking-tight leading-tight">{title}</span>
          {subtitle && <span className="text-[9px] text-white/50 leading-tight mt-0.5">{subtitle}</span>}
        </div>
      </div>
    );
  }

  if (type === 'special') {
    return (
      <div className={`flex items-center gap-6 px-6 sm:px-10 py-6 rounded-2xl border-4 ${c.border} bg-emerald-950/60 ${c.shadow} w-full max-w-[320px] sm:w-80 relative overflow-hidden group ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-transparent"></div>
        {Icon && <Icon className={`${c.text} animate-pulse`} size={42} />}
        <div className="flex flex-col relative z-10">
          <span className="text-lg font-black text-white italic tracking-tighter leading-none">{title}</span>
          {subtitle && <span className="text-[10px] text-emerald-400/80 font-bold leading-tight mt-1">{subtitle}</span>}
        </div>
      </div>
    );
  }

  return null;
};

const GlowingArrow = ({ label, direction = 'down', color = 'slate' }: { label?: string, direction?: 'down' | 'right' | 'left', color?: string }) => {
  const isHorizontal = direction !== 'down';
  return (
    <div className={`flex items-center justify-center relative ${isHorizontal ? 'h-0.5 w-12' : 'w-0.5 h-10'} bg-emerald-500/30`}>
      {label && (
        <span className={`absolute ${isHorizontal ? '-top-4 left-1/2 -translate-x-1/2' : 'top-1/2 -right-8 -translate-y-1/2'} text-[10px] font-black italic text-emerald-400 whitespace-nowrap`}>
          {label}
        </span>
      )}
      <div className={`absolute ${direction === 'down' ? 'bottom-0' : 'right-0'} transform ${direction === 'down' ? '' : direction === 'right' ? '-rotate-90' : 'rotate-90'}`}>
        <ArrowDown size={14} className="text-emerald-500/50" />
      </div>
    </div>
  );
};

export const Flowchart = ({ scale = 1 }: { scale?: number }) => {
  return (
    <div className="w-full bg-[#05070a] p-6 sm:p-12 flex flex-col items-center gap-0 font-sans selection:bg-emerald-500/30 overflow-x-hidden">
      <motion.div 
        style={{ transformOrigin: 'top center' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center w-full max-w-full"
      >
        <NeonShape 
          type="terminal" 
          color="green" 
          icon={Rocket} 
          title="START:" 
          subtitle="System Initialization" 
        />
        <GlowingArrow />

        <NeonShape 
          type="io" 
          color="blue" 
          icon={FileText} 
          title="User provides a" 
          subtitle="Claim or a URL" 
        />
        <GlowingArrow />

        <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-0">
          <NeonShape 
            type="decision" 
            color="green" 
            icon={User} 
            title="Is User Authenticated?" 
          />
          
          {/* Auth Fail Branch */}
          <div className="relative sm:absolute sm:left-full sm:ml-4 flex items-center">
            <div className="hidden sm:block w-12 h-0.5 bg-rose-500/30"></div>
            <div className="hidden sm:block absolute top-[-18px] left-4 text-[10px] font-black text-rose-400 italic">No</div>
            <NeonShape 
              type="process" 
              color="red" 
              icon={Lock} 
              title="Trigger Firebase Auth" 
              subtitle="(Redirects to login)" 
              className="w-full max-w-[200px] sm:w-56"
            />
          </div>
        </div>

        <GlowingArrow label="Yes" />

        <div className="relative flex items-center justify-center">
          <NeonShape 
            type="decision" 
            color="green" 
            icon={Globe} 
            title="Is the Input a URL?" 
          />
        </div>

        {/* URL Path Split */}
        <div className="flex flex-col sm:flex-row gap-8 sm:gap-24 mt-4 relative w-full items-center justify-center">
          {/* Left: URL True */}
          <div className="flex flex-col items-center">
            <div className="hidden sm:block absolute top-0 left-1/4 w-1/4 h-[1px] bg-emerald-500/30"></div>
            <GlowingArrow label="True" />
            <NeonShape 
              type="process" 
              color="blue" 
              icon={Bug} 
              title="Fetch & Extract" 
              subtitle="Website Metadata" 
              className="max-w-[200px]"
            />
          </div>

          {/* Right: URL False */}
          <div className="flex flex-col items-center">
            <div className="hidden sm:block absolute top-0 right-1/4 w-1/4 h-[1px] bg-emerald-500/30"></div>
            <GlowingArrow label="False" />
            <NeonShape 
              type="process" 
              color="blue" 
              icon={Type} 
              title="Execute Text" 
              subtitle="Normalization" 
              className="max-w-[200px]"
            />
          </div>
        </div>

        {/* Rejoin */}
        <div className="w-full flex justify-center mt-4">
          <div className="w-0.5 h-10 bg-emerald-500/30 relative">
            <div className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full border border-emerald-400/50 bg-slate-900"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
              <ArrowDown size={14} className="text-emerald-500/50" />
            </div>
          </div>
        </div>

        <NeonShape 
          type="special" 
          color="emerald" 
          icon={Cpu} 
          title="GEMINI 1.5 FLASH AI REASONING" 
          subtitle="(The core engine analyzing claims against global knowledge)" 
        />
        <GlowingArrow />

        <NeonShape 
          type="process" 
          color="blue" 
          icon={Gauge} 
          title="Generate Verdict Score &" 
          subtitle="Sentiment Analysis" 
        />
        <GlowingArrow />

        <NeonShape 
          type="process" 
          color="blue" 
          icon={Database} 
          title="Audit Trail Persistence" 
          subtitle="(Saving to Firestore Database)" 
        />
        <GlowingArrow />

        <NeonShape 
          type="io" 
          color="blue" 
          icon={Monitor} 
          title="DISPLAY: Verification Console" 
          subtitle="verdict, citations, and source credibility ratings" 
        />
        <GlowingArrow />

        <NeonShape 
          type="terminal" 
          color="green" 
          icon={Flag} 
          title="STOP" 
        />
      </motion.div>

      <div className="mt-12 text-blue-400/30 text-[8px] font-mono tracking-widest uppercase flex gap-8">
        <span>// SECURITY_PROTOCOL_VERIFIED</span>
        <span>// LLM_LATENCY_OPTIMIZED</span>
      </div>
    </div>
  );
};

