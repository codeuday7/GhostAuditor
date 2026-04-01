'use client';

import React from 'react';
import { InsightSummary } from '@/types';
import { motion } from 'framer-motion';
import { formatDate } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

interface InsightStripProps {
    summary: InsightSummary;
}

export function InsightStrip({ summary }: InsightStripProps) {
    const statItem = (label: string, value: string | number, icon?: React.ReactNode) => (
        <div className="flex items-center gap-4 px-6 py-4 glass-panel rounded-2xl hover:shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all min-w-max hover:-translate-y-0.5 group">
            {icon && <div className="p-3 bg-[#060813]/60 rounded-xl border border-white/5 shadow-inner group-hover:border-white/10 transition-colors">{icon}</div>}
            <div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{label}</div>
                <div className="text-2xl font-black text-white tracking-tight drop-shadow-sm">{value}</div>
            </div>
        </div>
    );

    // Safe access with fallbacks
    const severityLabel = summary?.severity_label ?? 'low';
    const scoreExplanation = summary?.score_explanation ?? '';
    const totalFindings = summary?.total_findings ?? 0;
    const criticalCount = summary?.critical_count ?? 0;
    const highCount = summary?.high_count ?? 0;
    const attackSurfaceAssets = summary?.attack_surface_assets ?? 0;
    const predictionsCount = summary?.predictions_count ?? 0;
    const createdAt = summary?.created_at ?? new Date().toISOString();

    const bannerStyle =
        severityLabel === 'critical'
            ? 'glass-panel bg-red-500/10 border-l-4 border-l-red-500 border-red-500/20 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.1)]'
            : severityLabel === 'high'
            ? 'glass-panel bg-orange-500/10 border-l-4 border-l-orange-500 border-orange-500/20 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.1)]'
            : severityLabel === 'medium'
            ? 'glass-panel bg-yellow-500/10 border-l-4 border-l-yellow-500 border-yellow-500/20 text-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.1)]'
            : 'glass-panel bg-green-500/10 border-l-4 border-l-green-500 border-green-500/20 text-green-400 shadow-[0_0_20px_rgba(34,197,94,0.1)]';

    return (
        <div className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={`flex items-start md:items-center gap-5 p-6 rounded-2xl border ${bannerStyle}`}
            >
                <div className="p-2.5 bg-[#0a0b12]/50 rounded-full backdrop-blur-md shadow-inner hidden md:block border border-white/5">
                    <AlertCircle className="w-6 h-6 opacity-90" />
                </div>
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest opacity-90 mb-2 drop-shadow-sm">
                        Top Risk Level: <span className="text-white">{severityLabel}</span>
                    </h3>
                    <p className="text-[15px] font-medium opacity-90 leading-relaxed max-w-4xl text-gray-300 drop-shadow-sm">{scoreExplanation}</p>
                </div>
            </motion.div>

            <div className="overflow-x-auto pb-4 pt-2 w-full custom-scrollbar">
                <div className="flex gap-4">
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                        {statItem('Findings', totalFindings, <span className="text-xl drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">🎯</span>)}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}>
                        {statItem('Critical Alert', criticalCount, <span className="text-xl drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">⚠️</span>)}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
                        {statItem('High Risk', highCount, <span className="text-xl drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]">🟧</span>)}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
                        {statItem('Attack Sub-Nodes', attackSurfaceAssets, <span className="text-xl drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">🌐</span>)}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                        {statItem('AI Predictions', predictionsCount, <span className="text-xl drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]">🤖</span>)}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
                        {statItem('Scanned Event', formatDate(createdAt), <span className="text-xl drop-shadow-[0_0_8px_rgba(34,197,94,0.5)]">⏱️</span>)}
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
