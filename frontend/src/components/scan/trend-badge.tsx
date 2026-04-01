'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export function TrendBadge({ trend }: { trend: string }) {
    const t = (trend || 'stable').toLowerCase();

    const getProps = () => {
        if (t === 'worsening') return { color: 'bg-red-500/10 border-red-500/20 text-red-400', icon: <ArrowUpRight className="w-4 h-4" /> };
        if (t === 'improving') return { color: 'bg-green-500/10 border-green-500/20 text-green-400', icon: <ArrowDownRight className="w-4 h-4" /> };
        return { color: 'bg-white/5 border-white/10 text-gray-400', icon: <Minus className="w-4 h-4" /> };
    };

    const { color, icon } = getProps();

    return (
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold text-[10px] uppercase tracking-widest shadow-inner ${color}`}>
            {icon}
            {trend}
        </div>
    );
}
