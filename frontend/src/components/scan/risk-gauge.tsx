'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface RiskGaugeProps {
    score: number;
    size?: number;
    label?: string;
}

export function RiskGauge({ score, size = 160, label = 'Unknown' }: RiskGaugeProps) {
    const [displayScore, setDisplayScore] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setDisplayScore((prev) => {
                if (prev < score) {
                    return Math.min(prev + score / 10, score);
                }
                return prev;
            });
        }, 50);

        return () => clearInterval(interval);
    }, [score]);

    const getColor = (value: number): string => {
        if (value <= 20) return '#4ade80'; // rgb(74 222 128) Green
        if (value <= 40) return '#facc15'; // rgb(250 204 21) Yellow
        if (value <= 70) return '#fb923c'; // rgb(251 146 60) Orange
        return '#f87171'; // rgb(248 113 113) Red
    };

    const dropShadowColor = (value: number): string => {
        if (value <= 20) return 'rgba(74,222,128,0.5)';
        if (value <= 40) return 'rgba(250,204,21,0.5)';
        if (value <= 70) return 'rgba(251,146,60,0.5)';
        return 'rgba(248,113,113,0.5)';
    };

    const radius = size / 2 - 12;
    const circumference = Math.PI * radius;
    const offset = circumference - (displayScore / 100) * circumference;

    return (
        <div className="flex flex-col items-center gap-1 glass-panel p-4 rounded-2xl relative overflow-hidden group hover:shadow-[0_0_20px_rgba(255,255,255,0.05)] transition-all">
            <div className="relative">
                <svg
                    width={size}
                    height={size / 2 + 10}
                    viewBox={`0 0 ${size} ${size / 2 + 10}`}
                    className="overflow-visible"
                >
                <defs>
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={dropShadowColor(displayScore)} />
                    </filter>
                    <linearGradient id="trackGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="rgba(255,255,255,0.05)" />
                        <stop offset="50%" stopColor="rgba(255,255,255,0.1)" />
                        <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
                    </linearGradient>
                </defs>
                {/* Background arc */}
                <path
                    d={`M 12 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 12} ${size / 2}`}
                    fill="none"
                    stroke="url(#trackGradient)"
                    strokeWidth="12"
                    strokeLinecap="round"
                />
                {/* Colored arc */}
                <motion.path
                    d={`M 12 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 12} ${size / 2}`}
                    fill="none"
                    stroke={getColor(displayScore)}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    filter="url(#glow)"
                />
                </svg>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="text-4xl font-extrabold text-white font-mono tracking-tighter leading-none drop-shadow-md">
                        {Math.round(displayScore)}
                    </div>
                </div>
            </div>
            <div className={`text-[10px] font-bold uppercase tracking-widest mt-2 ${displayScore > 70 ? 'text-red-400' : displayScore > 40 ? 'text-orange-400' : displayScore > 20 ? 'text-yellow-400' : 'text-green-400'}`}>
                Risk Score: {label}
            </div>
        </div>
    );
}
