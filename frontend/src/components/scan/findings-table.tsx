'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Finding } from '@/types';
import { Search, Filter, ShieldAlert, Lock, ChevronDown, ChevronUp, Server } from 'lucide-react';
import Link from 'next/link';

interface FindingsTableProps {
    findings: Finding[];
    verified: boolean;
    domain: string;
}

export function FindingsTable({ findings, verified, domain }: FindingsTableProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [severityFilter, setSeverityFilter] = useState<string>('all');
    const [expandedFindingId, setExpandedFindingId] = useState<string | null>(null);

    const filteredFindings = findings.filter(f => {
        const matchesSearch = f.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
            f.value.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSeverity = severityFilter === 'all' || f.severity.toLowerCase() === severityFilter.toLowerCase();
        return matchesSearch && matchesSeverity;
    });

    const getSeverityStyles = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/30';
            case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/30';
            case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30';
            case 'low': return 'bg-green-500/10 text-green-500 border-green-500/30';
            default: return 'bg-white/5 text-gray-400 border-white/10';
        }
    };

    const toggleExpand = (id: string) => {
        setExpandedFindingId(prev => (prev === id ? null : id));
    };

    if (findings.length === 0) {
        return (
            <div className="glass-panel rounded-2xl p-10 text-center flex flex-col items-center justify-center">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                    <ShieldAlert className="w-8 h-8 text-gray-500" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2 tracking-tight">System Secure</h3>
                <p className="text-gray-400">No verifiable active signals or exposures mapped.</p>
            </div>
        );
    }

    // Card Variants for staggered reveal
    const cardVariants: any = {
        hidden: { opacity: 0, y: 15 },
        show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 400, damping: 25 } }
    };

    return (
        <div className="flex flex-col gap-6">
            {/* Toolbar */}
            <div className="glass-panel p-4 rounded-xl flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Filter signals or exposures..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-[#060813]/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all text-white placeholder-gray-500 shadow-inner"
                    />
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <Filter className="w-4 h-4 text-gray-500 hidden md:block" />
                    <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                        className="w-full md:w-48 px-4 py-2 bg-[#060813]/50 border border-white/10 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-indigo-500/50 appearance-none font-medium transition-all shadow-inner"
                    >
                        <option value="all">All Priorities</option>
                        <option value="critical">Critical Level</option>
                        <option value="high">High Risk</option>
                        <option value="medium">Medium Issue</option>
                        <option value="low">Low Impact</option>
                    </select>
                </div>
            </div>

            {/* Redacted Banner */}
            {!verified && (
                <div className="glass-panel bg-indigo-500/10 px-5 py-3 border border-indigo-500/20 rounded-xl flex items-center gap-3 text-indigo-200 text-sm shadow-[0_0_15px_rgba(79,70,229,0.1)]">
                    <Lock className="w-4 h-4 flex-shrink-0 text-indigo-400" />
                    <span>Raw values and technical proofs are partially redacted. <Link href={`/verify/${domain}`} className="font-bold underline underline-offset-4 decoration-indigo-500/50 hover:text-white transition-colors">Verify domain ownership</Link> to unlock complete transparency.</span>
                </div>
            )}

            {/* Findings List */}
            <motion.div 
                className="flex flex-col gap-3"
                initial="hidden"
                animate="show"
                variants={{
                    show: { transition: { staggerChildren: 0.05 } }
                }}
            >
                {filteredFindings.map((finding) => {
                    const isExpanded = expandedFindingId === finding.id;
                    const maskedValue = finding.context?.masked_value || finding.value;
                    // When verified: always show the raw unmasked value from the finding itself
                    const displayValue = verified ? finding.value : maskedValue;
                    const isValueRedacted = !verified;

                    return (
                        <motion.div 
                            key={finding.id} 
                            variants={cardVariants}
                            className={`glass-panel rounded-xl overflow-hidden transition-all duration-200 ${isExpanded ? 'ring-1 ring-white/20 shadow-lg' : 'hover:border-white/20'}`}
                        >
                            {/* Card Header (Clickable) */}
                            <div 
                                onClick={() => toggleExpand(finding.id)}
                                className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group hover:bg-white/[0.02]"
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${getSeverityStyles(finding.severity)} shadow-sm`}>
                                        {finding.severity}
                                    </span>
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-white tracking-tight flex items-center gap-2">
                                            {finding.type}
                                        </span>
                                        <span className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                                            <Server className="w-3 h-3" />
                                            {finding.source}
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center justify-between md:justify-end gap-6 flex-1">
                                    <div className="flex items-center gap-2">
                                        <code className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap border ${isValueRedacted ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20 blur-[1px] hover:blur-none transition-all' : 'bg-[#060813] text-gray-300 border-white/10 shadow-sm'}`}>
                                            {displayValue}
                                        </code>
                                        {isValueRedacted && <Lock className="w-3.5 h-3.5 text-indigo-400" />}
                                    </div>
                                    <button className="text-gray-500 group-hover:text-white transition-colors p-1 bg-white/5 rounded-full border border-white/5">
                                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Card Body (Expanded) */}
                            <AnimatePresence>
                                {isExpanded && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <div className="px-5 py-5 bg-[#060813]/60 border-t border-white/5">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-4">
                                                    <div>
                                                        <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Technical Context</div>
                                                        <div className="glass-panel p-4 rounded-xl space-y-3 bg-[#0a0b12]">
                                                            <div className="flex justify-between items-center pb-2 border-b border-white/5">
                                                                <span className="text-sm text-gray-400">Confidence Weight</span>
                                                                <span className="font-mono text-xs font-bold px-2 py-1 bg-white/5 border border-white/10 rounded text-gray-300">
                                                                    {finding.context.confidence_label || `${(finding.confidence * 100).toFixed(0)}%`}
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-sm text-gray-400">Discovery Node</span>
                                                                <span className="font-mono text-xs px-2 py-1 bg-white/5 border border-white/10 rounded text-gray-300">
                                                                    {finding.context.port ? `Port ${finding.context.port}` : 'Passive Enumeration'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Heuristic Proof</div>
                                                    <div className="bg-[#03040b] border border-white/10 p-4 rounded-xl shadow-inner text-xs font-mono text-green-400/90 overflow-x-auto custom-scrollbar relative">
                                                        {(!verified) && (
                                                            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-4 text-center">
                                                                <Lock className="w-5 h-5 text-indigo-400 mb-2" />
                                                                <span className="text-white text-sm font-semibold">Technical Data Protected</span>
                                                                <span className="text-indigo-200 text-xs mt-1">Verify domain to unlock raw payload details.</span>
                                                                <Link href={`/verify/${domain}`} className="mt-3 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-colors shadow-[0_0_10px_rgba(79,70,229,0.3)]">
                                                                    Unlock Now
                                                                </Link>
                                                            </div>
                                                        )}
                                                        {finding.context.proof ? (
                                                            <pre className={`${!verified ? 'opacity-30 blur-[2px] select-none' : ''}`}>{finding.context.proof}</pre>
                                                        ) : (
                                                            <span className="text-gray-600 italic">No exact payload proof extracted for validation.</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    );
                })}
            </motion.div>

            {filteredFindings.length === 0 && (
                <div className="glass-panel p-8 text-center text-gray-400 rounded-xl">
                    No explicit findings matched your search criteria.
                </div>
            )}
        </div>
    );
}
