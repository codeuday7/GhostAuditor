'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface SeverityBarProps {
    critical: number;
    high: number;
    medium: number;
    low: number;
}

export function SeverityBar({ critical, high, medium, low }: SeverityBarProps) {
    const total = critical + high + medium + low;

    if (total === 0) {
        return (
            <div className="h-6 bg-white/5 rounded-full border border-white/10 flex items-center justify-center overflow-hidden shadow-inner">
                <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Safe Segment</span>
            </div>
        );
    }

    const pCritical = (critical / total) * 100;
    const pHigh = (high / total) * 100;
    const pMedium = (medium / total) * 100;
    const pLow = (low / total) * 100;

    const TooltipItem = ({ label, count, color }: { label: string, count: number, color: string }) => {
        if (count === 0) return null;
        return (
            <div className="flex items-center gap-2 text-xs">
                <div className={`w-3 h-3 rounded-full ${color} shadow-sm`} />
                <span className="text-gray-400 font-medium">{label}:</span>
                <span className="text-white font-bold">{count}</span>
            </div>
        );
    };

    return (
        <div className="space-y-4">
            {/* The Bar */}
            <div className="h-4 flex rounded-full overflow-hidden shadow-inner border border-white/10 relative">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pCritical}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-red-500 to-red-400 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]"
                />
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pHigh}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.1 }}
                    className="h-full bg-gradient-to-r from-orange-500 to-orange-400 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]"
                />
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pMedium}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                    className="h-full bg-gradient-to-r from-yellow-500 to-yellow-400 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]"
                />
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pLow}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                    className="h-full bg-gradient-to-r from-green-500 to-green-400 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]"
                />
            </div>

            {/* Legend */}
            <div className="flex flex-wrap justify-between items-center gap-4 bg-[#0a0b12] p-4 rounded-xl border border-white/5 shadow-inner">
                <TooltipItem label="Critical" count={critical} color="bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                <TooltipItem label="High" count={high} color="bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]" />
                <TooltipItem label="Medium" count={medium} color="bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.8)]" />
                <TooltipItem label="Low" count={low} color="bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
            </div>
        </div>
    );
}
