'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FixSuggestion } from '@/types';
import { Wrench, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

interface FixSuggestionsSectionProps {
    fixes: FixSuggestion[];
    verified: boolean;
    domain: string;
}

export function FixSuggestionsSection({ fixes, verified, domain }: FixSuggestionsSectionProps) {
    if (!fixes || fixes.length === 0) return null;

    return (
        <div className="space-y-6">
            {!verified && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 bg-[#060813]/60 border border-indigo-500/30 rounded-2xl shadow-inner gap-4">
                    <div className="flex items-center gap-4">
                        <CheckCircle2 className="w-6 h-6 text-indigo-400 drop-shadow-[0_0_8px_rgba(79,70,229,0.8)] flex-shrink-0" />
                        <p className="text-[15px] text-gray-300 font-medium leading-relaxed">
                            <span className="font-extrabold text-white">Execution Plan Restricted:</span> Specific command remediation and architectural fixes are generalized.
                        </p>
                    </div>
                    <Link
                        href={`/verify/${domain}`}
                        className="px-5 py-2.5 bg-indigo-600 text-white font-semibold text-sm rounded-xl hover:bg-indigo-500 transition-all shadow-[0_0_15px_rgba(79,70,229,0.4)] whitespace-nowrap flex items-center gap-2 active:scale-95"
                    >
                        Verify Now
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fixes.map((fix, idx) => {
                    const displayCode = verified ? fix.code_snippet : 'sudo domain-verify to view commands...';
                    return (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="glass-panel rounded-2xl p-6 hover:shadow-[0_0_20px_rgba(255,255,255,0.05)] transition-all group flex flex-col h-full border-white/5 hover:border-white/10"
                        >
                            <div className="flex items-start gap-4 mb-5">
                                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl shadow-[inset_0_2px_4px_rgba(255,255,255,0.1)] border border-blue-500/20 group-hover:scale-105 transition-transform flex-shrink-0 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                                    <Wrench className="w-5 h-5 drop-shadow-sm" />
                                </div>
                                <div>
                                    <h4 className="text-white font-bold text-lg tracking-tight mb-2 drop-shadow-sm">{fix.title}</h4>
                                    <p className="text-sm text-gray-400 leading-relaxed font-medium">{fix.description}</p>
                                </div>
                            </div>
                            
                            <div className="mt-auto pt-5 border-t border-white/5">
                                <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3 ml-1">Remediation Snippet</div>
                                <div className="bg-[#0a0b12] border border-white/5 rounded-xl p-4 overflow-x-auto shadow-inner relative group-hover:border-white/10 transition-colors custom-scrollbar">
                                    <code className={`text-xs font-mono whitespace-pre ${verified ? 'text-gray-300' : 'text-gray-500 select-none filter blur-[1px]'}`}>
                                        {displayCode}
                                    </code>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
