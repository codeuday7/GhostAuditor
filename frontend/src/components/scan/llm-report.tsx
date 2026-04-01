'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import RemarkGfm from 'remark-gfm';
import { Copy, CopyCheck, Sparkles, FileText, AlertTriangle, BadgeCheck } from 'lucide-react';
import Link from 'next/link';

interface LLMReportSectionProps {
    report: string;
    verified: boolean;
    domain: string;
}

export function LLMReportSection({ report, verified, domain }: LLMReportSectionProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(report);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const firstParagraphLength = report.indexOf('\n\n') > 0 ? report.indexOf('\n\n') : 200;
    const preview = report.slice(0, firstParagraphLength);

    // Structure parser
    const sections: Record<string, string> = {
        'Summary': '',
        'Top Risks': '',
        'Recommended Actions': ''
    };

    // Very naive split for our rigid exact structure
    let currentKey = '';
    report.split('\n').forEach(line => {
        if (line.startsWith('# Summary')) currentKey = 'Summary';
        else if (line.startsWith('# Top Risks')) currentKey = 'Top Risks';
        else if (line.startsWith('# Recommended Actions')) currentKey = 'Recommended Actions';
        else {
            if (currentKey) {
                sections[currentKey] += line + '\n';
            }
        }
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#060813]/60 border border-indigo-500/30 rounded-xl shadow-inner shadow-indigo-500/20">
                        <Sparkles className="w-6 h-6 text-indigo-400 drop-shadow-[0_0_8px_rgba(79,70,229,0.8)]" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white tracking-tight drop-shadow-md">AI Context Synthesis</h2>
                        <p className="text-sm text-gray-400 font-medium flex items-center gap-1.5 mt-0.5 tracking-wide">
                            Powered by Gemini 2.0 Flash <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block shadow-[0_0_8px_rgba(79,70,229,0.8)]"/> Validated Data Only
                        </p>
                    </div>
                </div>
                {verified && (
                    <button
                        onClick={handleCopy}
                        className="px-5 py-2.5 bg-white/5 border border-white/10 shadow-inner rounded-xl text-sm font-semibold text-gray-300 hover:bg-white/10 hover:border-indigo-500/50 hover:text-indigo-400 hover:shadow-[0_0_15px_rgba(79,70,229,0.2)] flex items-center justify-center gap-2 transition-all active:scale-95 whitespace-nowrap"
                    >
                        {copied ? (
                            <>
                                <CopyCheck className="w-4 h-4 text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.5)]" /> Copied Text
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4" /> Copy Report
                            </>
                        )}
                    </button>
                )}
            </div>

            <div className={`glass-panel rounded-3xl overflow-hidden relative shadow-2xl ${!verified ? 'border-white/10' : 'border-white/10'}`}>
                {verified ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-px bg-white/10">
                        {/* Summary Section */}
                        {sections['Summary'] && (
                            <div className="md:col-span-12 p-8 bg-[#0a0b12]">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="p-2.5 bg-[#060813]/60 border border-blue-500/30 shadow-inner rounded-xl">
                                        <FileText className="w-5 h-5 text-blue-400" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white tracking-tight">Executive Summary</h3>
                                </div>
                                <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-p:text-gray-300 font-medium">
                                    <ReactMarkdown>{sections['Summary']}</ReactMarkdown>
                                </div>
                            </div>
                        )}

                        {/* Top Risks Section */}
                        {sections['Top Risks'] && (
                            <div className="md:col-span-6 p-8 bg-[#060813] border-t border-white/10 md:border-t-0 md:border-r">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-xl shadow-inner"><AlertTriangle className="w-5 h-5 text-red-500" /></div>
                                    <h3 className="text-xl font-bold text-white tracking-tight">Top Extracted Risks</h3>
                                </div>
                                <div className="prose prose-invert max-w-none prose-li:text-gray-300 prose-li:marker:text-red-500 font-medium">
                                    <ReactMarkdown remarkPlugins={[RemarkGfm]}>{sections['Top Risks']}</ReactMarkdown>
                                </div>
                            </div>
                        )}

                        {/* Actions Section */}
                        {sections['Recommended Actions'] && (
                            <div className="md:col-span-6 p-8 bg-[#060813] border-t border-white/10 md:border-t-0">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="p-2.5 bg-green-500/10 border border-green-500/30 rounded-xl shadow-inner"><BadgeCheck className="w-5 h-5 text-green-400" /></div>
                                    <h3 className="text-xl font-bold text-white tracking-tight">Prioritized Actions</h3>
                                </div>
                                <div className="prose prose-invert max-w-none prose-li:text-gray-300 prose-li:marker:text-green-400 font-medium">
                                    <ReactMarkdown remarkPlugins={[RemarkGfm]}>{sections['Recommended Actions']}</ReactMarkdown>
                                </div>
                            </div>
                        )}
                        
                        {/* Fallback for unstructured parsing */}
                        {!sections['Summary'] && !sections['Top Risks'] && !sections['Recommended Actions'] && (
                            <div className="md:col-span-12 p-8 bg-[#0a0b12]">
                                <div className="prose prose-invert max-w-none">
                                    <ReactMarkdown remarkPlugins={[RemarkGfm]}>{report}</ReactMarkdown>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="p-10 pb-40 bg-[#0a0b12] relative min-h-[400px]">
                        <div className="prose prose-invert max-w-none filter blur-md select-none opacity-30 mt-8 relative z-0">
                            <style>{`
                                .prose-invert h2 { color: #f3f4f6; font-size: 1.5rem; font-weight: 700; margin: 1.5rem 0 1rem 0; }
                                .prose-invert p { color: #9ca3af; margin: 0.75rem 0; line-height: 1.6; }
                            `}</style>
                            <ReactMarkdown remarkPlugins={[RemarkGfm]}>
                                {preview + "\n\n# Top Risks\n- Example risk masked\n- Example risk masked\n\n# Recommended Actions\n- Run updates\n- Check security"}
                            </ReactMarkdown>
                        </div>
                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#060813] via-[#060813]/80 to-transparent pointer-events-none z-10" />
                        
                        {/* Unlock badge */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-auto z-20">
                            <div className="glass-panel p-10 rounded-3xl border border-indigo-500/30 max-w-lg text-center shadow-[0_0_50px_rgba(79,70,229,0.2)]">
                                <div className="w-20 h-20 bg-indigo-500/10 border border-indigo-500/30 shadow-[0_0_30px_rgba(79,70,229,0.3)] rounded-full flex mx-auto items-center justify-center mb-6">
                                    <Sparkles className="w-10 h-10 text-indigo-400" />
                                </div>
                                <h3 className="text-2xl font-extrabold text-white mb-4 tracking-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">Premium AI Synthesis</h3>
                                <p className="text-gray-400 text-base mb-8 leading-relaxed max-w-sm mx-auto">
                                    The full executive briefing, contextual vulnerability mappings, and automated prioritized remediation plans are strictly restricted to verified organization members.
                                </p>
                                <Link
                                    href={`/verify/${domain}`}
                                    className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)] transition-all active:scale-95 mx-auto max-w-xs"
                                >
                                    Verify Domain Ownership
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
