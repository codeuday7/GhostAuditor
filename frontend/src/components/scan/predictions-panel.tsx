'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Prediction } from '@/types';
import { Brain, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface PredictionsPanelProps {
    predictions: Prediction[];
    verified: boolean;
    domain: string;
}

export function PredictionsPanel({ predictions, verified, domain }: PredictionsPanelProps) {
    if (!predictions || predictions.length === 0) return null;

    return (
        <div className="glass-panel overflow-hidden border border-white/10 shadow-2xl">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#060813]/60">
                <div className="flex items-center gap-3">
                    <Brain className="w-5 h-5 text-indigo-400 drop-shadow-[0_0_8px_rgba(79,70,229,0.8)]" />
                    <h3 className="text-xl font-bold text-white tracking-tight">Threat Predictions</h3>
                </div>
            </div>

            <div className="divide-y divide-white/5">
                {!verified && (
                    <div className="p-5 bg-indigo-500/10 flex items-center gap-4 text-sm text-indigo-300 border-b border-indigo-500/20 shadow-inner">
                        <TrendingUp className="w-5 h-5 flex-shrink-0 text-indigo-400" />
                        <span className="leading-relaxed font-medium">Predictive analysis is partially abstracted. <Link href={`/verify/${domain}`} className="font-bold underline text-indigo-400 hover:text-indigo-300 transition-colors drop-shadow-sm">Verify domain ownership</Link> for exact probabilistic threat forecasting.</span>
                    </div>
                )}

                {predictions.map((pred, idx) => {
                    const prob = verified ? pred.probability * 100 : (pred.probability * 100 > 50 ? 'High' : 'Low');

                    return (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="p-6 flex flex-col sm:flex-row gap-5 hover:bg-white/[0.03] transition-colors group"
                        >
                            {/* Probability Context */}
                            <div className="flex-shrink-0 flex items-center gap-4 sm:w-32">
                                <div className={`w-2 h-12 rounded-full ${pred.probability > 0.7 ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]' : pred.probability > 0.4 ? 'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.8)]' : 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]'}`} />
                                <div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Likelihood</div>
                                    <div className={`font-mono font-bold text-2xl tracking-tighter drop-shadow-sm ${pred.probability > 0.7 ? 'text-red-400' : pred.probability > 0.4 ? 'text-yellow-400' : 'text-green-400'}`}>
                                        {typeof prob === 'number' ? `${prob.toFixed(0)}%` : prob}
                                    </div>
                                </div>
                            </div>

                            {/* Threat Context */}
                            <div className="flex-grow space-y-2 sm:border-l border-white/10 sm:pl-6 leading-relaxed">
                                <h4 className="text-gray-200 font-extrabold text-lg tracking-tight group-hover:text-indigo-400 group-hover:drop-shadow-[0_0_5px_rgba(79,70,229,0.5)] transition-all">{pred.threat}</h4>
                                <p className="text-[15px] text-gray-400 font-medium">{pred.reasoning}</p>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
