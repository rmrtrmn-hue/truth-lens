import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  CheckCircle2, 
  CreditCard, 
  ShieldCheck, 
  Zap, 
  Loader2,
  Lock
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  theme: 'dark' | 'light';
}

export function CheckoutModal({ isOpen, onClose, onSuccess, theme }: CheckoutModalProps) {
  const [step, setStep] = useState<'details' | 'processing' | 'success'>('details');
  
  const handlePayment = () => {
    setStep('processing');
    setTimeout(() => {
      setStep('success');
      setTimeout(() => {
        onSuccess();
      }, 2000);
    }, 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className={cn(
          "relative w-full max-w-lg rounded-[2rem] overflow-hidden shadow-2xl border transition-colors duration-500",
          theme === 'dark' ? "bg-[#0f1218] border-slate-800 text-white" : "bg-white border-black/10 text-black"
        )}
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors z-10"
        >
          <X size={20} className="opacity-40" />
        </button>

        <AnimatePresence mode="wait">
          {step === 'details' && (
            <motion.div 
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-8 md:p-12"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                  <Zap size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Upgrade to Pro</h2>
                  <p className="text-xs font-bold uppercase tracking-widest opacity-40">Monthly Subscription</p>
                </div>
              </div>

              <div className="space-y-6 mb-10">
                <div className="flex items-start gap-4">
                  <div className="mt-1 text-indigo-500"><CheckCircle2 size={18} /></div>
                  <div>
                    <p className="text-sm font-bold">100 Verifications per month</p>
                    <p className="text-xs opacity-50">Ample quota for deep investigatory work.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="mt-1 text-indigo-500"><CheckCircle2 size={18} /></div>
                  <div>
                    <p className="text-sm font-bold">Priority Processing</p>
                    <p className="text-xs opacity-50">Bypass local queues for instant GPU access.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="mt-1 text-indigo-500"><CheckCircle2 size={18} /></div>
                  <div>
                    <p className="text-sm font-bold">Extended Input Capacity</p>
                    <p className="text-xs opacity-50">Analyze massive claims up to 5,000 characters.</p>
                  </div>
                </div>
              </div>

              <div className={cn(
                "p-6 rounded-2xl mb-8 flex items-center justify-between",
                theme === 'dark' ? "bg-white/5" : "bg-black/5"
              )}>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest opacity-40 mb-1">Total Due</p>
                  <p className="text-3xl font-bold">$12.00<span className="text-sm font-medium opacity-40">/mo</span></p>
                </div>
                <div className="text-right">
                  <ShieldCheck size={32} className="text-indigo-500 ml-auto mb-2 opacity-50" />
                  <p className="text-[10px] font-bold uppercase tracking-tighter opacity-40">Secure Transaction</p>
                </div>
              </div>

              <button 
                onClick={handlePayment}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold uppercase tracking-widest shadow-xl shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
              >
                <CreditCard size={18} />
                Confirm Membership
              </button>
              
              <p className="text-[10px] text-center mt-6 opacity-30 px-6">
                By subscribing, you agree to our terms of service. This is a simulated checkout flow for demonstration purposes.
              </p>
            </motion.div>
          )}

          {step === 'processing' && (
            <motion.div 
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-12 flex flex-col items-center justify-center text-center py-20"
            >
              <div className="relative w-24 h-24 mb-8">
                <motion.div 
                  className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                </div>
              </div>
              <h2 className="text-2xl font-bold tracking-tight mb-2">Verifying Payment</h2>
              <p className="text-sm opacity-50">Securely connecting to banking gateway...</p>
              
              <div className="mt-12 flex items-center gap-2 px-4 py-2 bg-indigo-500/10 rounded-full">
                <Lock size={12} className="text-indigo-500" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">256-bit AES Encryption</span>
              </div>
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div 
              key="success"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-12 flex flex-col items-center justify-center text-center py-20"
            >
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-24 h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/20 mb-8"
              >
                <CheckCircle2 size={48} />
              </motion.div>
              <h2 className="text-3xl font-bold tracking-tight mb-2">Welcome to Pro</h2>
              <p className="text-sm opacity-50 mb-8">Your account has been upgraded successfully.</p>
              
              <div className="w-full max-w-xs h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  className="h-full bg-emerald-500"
                  transition={{ duration: 2 }}
                />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-4 opacity-40">Redirecting to Dashboard...</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
