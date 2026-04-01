'use client';

import React from 'react';
import { AlertCircle, ShieldAlert, Shield, ShieldCheck } from 'lucide-react';

export function RiskBadge({ severity }: { severity: string }) {
    const s = (severity || 'unknown').toLowerCase();

    const getProps = () => {
        if (s === 'critical') return { color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: <ShieldAlert className="w-4 h-4" /> };
        if (s === 'high') return { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: <AlertCircle className="w-4 h-4" /> };
        if (s === 'medium') return { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', icon: <Shield className="w-4 h-4" /> };
        if (s === 'low') return { color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: <ShieldCheck className="w-4 h-4" /> };
        return { color: 'bg-white/5 text-gray-400 border-white/10', icon: <Shield className="w-4 h-4" /> };
    };

    const { color, icon } = getProps();

    return (
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold text-[10px] uppercase tracking-widest shadow-inner ${color}`}>
            {icon}
            {severity}
        </div>
    );
}
