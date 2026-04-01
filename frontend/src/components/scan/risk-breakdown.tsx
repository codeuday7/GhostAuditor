'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { OSINTDetails, InsightSummary } from '@/types';
import { ShieldAlert, AlertTriangle, ShieldCheck, Shield } from 'lucide-react';

interface RiskBreakdownProps {
    details?: OSINTDetails;
    summary: InsightSummary;
}

export function RiskBreakdown({ details, summary }: RiskBreakdownProps) {
    const rawScore = summary.risk_score;
    const isSslInvalid = details?.ssl?.valid === false;
    const isSslExpiring = !isSslInvalid && (details?.ssl?.days_left ?? 365) < 30 && (details?.ssl?.days_left ?? 365) >= 0;
    const hasMissingHeaders = (details?.headers?.missing_count ?? 0) > 2;
    const hasManyPorts = (details?.exposure?.count ?? 0) > 5;
    const hasManySubdomains = (details?.subdomains?.count ?? 0) > 25;

    const rules = [
        {
            name: "Invalid SSL Certificate",
            description: "No secure connection established",
            penalty: 30,
            triggered: isSslInvalid
        },
        {
            name: "SSL Expiring Soon",
            description: "Certificate expires in less than 30 days",
            penalty: 10,
            triggered: isSslExpiring
        },
        {
            name: "Missing Security Headers",
            description: "More than 2 critical HTTP headers absent",
            penalty: 20,
            triggered: hasMissingHeaders
        },
        {
            name: "High Internet Exposure",
            description: "More than 5 open ports detected",
            penalty: 25,
            triggered: hasManyPorts
        },
        {
            name: "Large Attack Surface",
            description: "More than 25 subdomains enumerated",
            penalty: 15,
            triggered: hasManySubdomains
        }
    ];

    const TriggerIcon = ({ triggered }: { triggered: boolean }) => {
        if (triggered) {
            return <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />;
        }
        return <ShieldCheck className="w-5 h-5 text-green-400 flex-shrink-0" />;
    };

    return (
        <div className="glass-panel overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#060813]/60">
                <div className="flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-lg font-bold text-white tracking-tight">Base Heuristics</h3>
                </div>
                <div className="text-2xl font-black text-white font-mono tracking-tighter drop-shadow-md">
                    {rawScore.toFixed(0)}<span className="text-sm text-gray-500 font-medium">/100</span>
                </div>
            </div>

            <div className="p-6 space-y-5">
                <div className="flex items-start gap-3 p-4 bg-indigo-500/10 rounded-xl mb-6 text-sm text-indigo-300 border border-indigo-500/20 shadow-inner">
                    <Shield className="w-5 h-5 flex-shrink-0 mt-0.5 text-indigo-400" />
                    <span className="leading-relaxed">Risk scores are derived purely from observable open-source signals and not from confirmed intrusive vulnerabilities.</span>
                </div>

                <div className="space-y-3">
                    {rules.map((rule, idx) => (
                        <motion.div 
                            key={idx}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className={`flex items-center justify-between p-4 rounded-xl border transition-all ${rule.triggered ? 'bg-red-500/10 border-red-500/20 shadow-inner' : 'bg-white/5 border-white/5'}`}
                        >
                            <div className="flex items-start gap-4">
                                <div className={`p-2 rounded-lg ${rule.triggered ? 'bg-[#0a0b12] shadow-sm border border-red-500/10' : 'bg-[#0a0b12] border border-white/5 shadow-inner'}`}>
                                    <TriggerIcon triggered={rule.triggered} />
                                </div>
                                <div>
                                    <div className={`font-bold tracking-tight mb-0.5 ${rule.triggered ? 'text-red-400' : 'text-gray-200'}`}>
                                        {rule.name}
                                    </div>
                                    <div className={`text-xs ${rule.triggered ? 'text-red-300/70' : 'text-gray-500'}`}>
                                        {rule.description}
                                    </div>
                                </div>
                            </div>
                            <div className={`font-mono font-bold text-lg ${rule.triggered ? 'text-red-400 drop-shadow-[0_0_5px_rgba(248,113,113,0.5)]' : 'text-gray-500'}`}>
                                {rule.triggered ? `+${rule.penalty}` : '0'}
                            </div>
                        </motion.div>
                    ))}
                </div>
                
                <div className="text-xs text-gray-500 text-center pt-5 border-t border-white/5 mt-6 font-medium">
                    Additional predictions (+5 each) and verification confidence (+10%) may logically scale the final native score.
                </div>
            </div>
        </div>
    );
}
