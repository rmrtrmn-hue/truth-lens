import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  BarChart3, 
  Shield, 
  ArrowLeft,
  Search,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Activity,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { getAllUsers, getAllVerifications, UserProfile } from '@/src/services/firebase';
import { VerdictBadge } from './VerdictBadge';

interface AdminDashboardProps {
  onBack: () => void;
  theme: 'dark' | 'light';
}

export function AdminDashboard({ onBack, theme }: AdminDashboardProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const [u, v] = await Promise.all([
          getAllUsers(),
          getAllVerifications()
        ]);
        setUsers(u);
        setVerifications(v);
      } catch (err) {
        console.error("Admin fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const totalUsage = users.reduce((acc, curr) => acc + curr.usageCount, 0);
  const proUsers = users.filter(u => u.tier === 'pro').length;

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(search.toLowerCase()) || 
    u.displayName?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Activity className="animate-spin text-indigo-500" size={40} />
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen p-6 md:p-12 transition-colors duration-500",
      theme === 'dark' ? "bg-[#090a0c] text-white" : "bg-[#F5F5F3] text-black"
    )}>
      <header className="max-w-7xl mx-auto mb-12 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 hover:bg-indigo-500/10 hover:text-indigo-500 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tighter">Command Center</h1>
            <p className="text-xs font-bold uppercase tracking-widest opacity-40">System Administration</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Main Engine</p>
            <p className="text-sm font-bold text-emerald-500 flex items-center gap-2 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Operational
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <Shield size={24} />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Total Users', value: users.length, icon: Users, color: 'text-blue-500' },
            { label: 'Pro Members', value: proUsers, icon: TrendingUp, color: 'text-violet-500' },
            { label: 'Total Scans', value: totalUsage, icon: BarChart3, color: 'text-indigo-500' },
            { label: 'System Health', value: '99.9%', icon: Activity, color: 'text-emerald-500' },
          ].map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={cn(
                "p-6 rounded-3xl border shadow-sm",
                theme === 'dark' ? "bg-white/5 border-white/5" : "bg-white border-black/5"
              )}
            >
              <div className={cn("w-10 h-10 rounded-xl mb-4 flex items-center justify-center bg-current/10", stat.color)}>
                <stat.icon size={20} />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">{stat.label}</p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* User List */}
          <div className={cn(
            "lg:col-span-2 rounded-3xl border shadow-xl overflow-hidden",
            theme === 'dark' ? "bg-[#0f1218] border-slate-800" : "bg-white border-black/10"
          )}>
            <div className="p-6 border-b border-black/5 dark:border-white/5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">User Directory</h2>
              <div className="relative flex-1 max-w-xs">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search profiles..."
                  className="w-full bg-black/5 dark:bg-white/5 border-none rounded-xl py-2 pl-10 text-xs focus:ring-1 ring-indigo-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] uppercase tracking-widest opacity-40 border-b border-black/5 dark:border-white/5">
                    <th className="px-6 py-4 font-bold">User</th>
                    <th className="px-6 py-4 font-bold">Tier</th>
                    <th className="px-6 py-4 font-bold text-center">Usage</th>
                    <th className="px-6 py-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/5">
                  {filteredUsers.map((user) => (
                    <tr key={user.uid} className="group hover:bg-black/[0.02] dark:hover:bg-white/[0.01] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-500 flex items-center justify-center font-bold text-xs">
                            {user.displayName?.[0] || 'U'}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{user.displayName || 'Anonymous User'}</p>
                            <p className="text-[10px] opacity-40">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest",
                          user.tier === 'pro' ? "bg-indigo-500 text-white" : "bg-black/10 dark:bg-white/10 opacity-60"
                        )}>
                          {user.tier}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-sm font-mono">{user.usageCount}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 opacity-20 hover:opacity-100 transition-opacity">
                          <ExternalLink size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="space-y-6">
            <div className={cn(
              "p-6 rounded-3xl border shadow-xl",
              theme === 'dark' ? "bg-[#0f1218] border-slate-800" : "bg-white border-black/10"
            )}>
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Activity size={20} className="text-indigo-500" />
                Live Feed
              </h2>
              <div className="space-y-4">
                {verifications.map((v) => (
                  <div key={v.id} className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-transparent hover:border-indigo-500/20 transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[9px] font-bold uppercase tracking-widest opacity-40">{v.sourceType} Scan</span>
                      <VerdictBadge verdict={v.verdict} />
                    </div>
                    <p className="text-xs font-medium truncate mb-2">{v.input}</p>
                    <div className="flex items-center justify-between text-[9px] opacity-40">
                      <span>{new Date(v.timestamp?.seconds * 1000).toLocaleTimeString()}</span>
                      <ChevronRight size={10} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-3xl space-y-4">
              <div className="flex items-center gap-2 text-amber-500">
                <AlertCircle size={18} />
                <h3 className="text-xs font-bold uppercase tracking-widest">Active Alerts</h3>
              </div>
              <p className="text-[11px] leading-relaxed opacity-60">
                Large language model latency is currently higher than average. Monitoring throughput closely.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
