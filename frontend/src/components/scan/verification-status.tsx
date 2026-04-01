'use client';

import React from 'react';
import { VerificationStatus } from '@/types';
import { ShieldCheck, ShieldAlert, FileText, CheckCircle2, Clock, XCircle, FileImage, Shield } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export function DomainVerificationStatus({ verification }: { verification: VerificationStatus }) {
    if (!verification) return null;

    // Demo bypass whitelist — must mirror engines/verification_methods.py
    const DEMO_BYPASS_DOMAINS = new Set(["sanskriti.edu.in", "demo.com"]);
    const isDemoMode = DEMO_BYPASS_DOMAINS.has(verification.domain ?? '');

    const isVerified = verification.verified || isDemoMode;

    return (
        <div className={`glass-panel border rounded-3xl p-8 shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
            isDemoMode
                ? 'border-amber-500/40'
                : isVerified
                    ? 'border-green-500/30'
                    : 'border-white/10'
        }`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-5">
                    {isDemoMode ? (
                        <div className="p-4 bg-amber-500/10 rounded-2xl shadow-inner border border-amber-500/30 flex-shrink-0">
                            <ShieldCheck className="w-8 h-8 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                        </div>
                    ) : isVerified ? (
                        <div className="p-4 bg-green-500/10 rounded-2xl shadow-inner border border-green-500/30 flex-shrink-0">
                            <ShieldCheck className="w-8 h-8 text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]" />
                        </div>
                    ) : (
                        <div className="p-4 bg-white/5 rounded-2xl shadow-inner border border-white/10 flex-shrink-0">
                            <ShieldAlert className="w-8 h-8 text-gray-400 drop-shadow-sm" />
                        </div>
                    )}
                    <div className="pt-1">
                        <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-2xl font-bold text-white tracking-tight drop-shadow-md">
                                {isDemoMode ? '✓ VERIFIED (DEMO MODE)' : isVerified ? 'Domain Ownership Verified' : 'Domain Unverified'}
                            </h3>
                            {isDemoMode && (
                                <span className="px-2.5 py-1 text-[10px] font-black tracking-widest uppercase bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-full shadow-[0_0_10px_rgba(251,191,36,0.25)]">
                                    DEMO MODE
                                </span>
                            )}
                        </div>
                        {isDemoMode ? (
                            <p className="text-amber-200/80 text-[15px] font-medium leading-relaxed max-w-2xl drop-shadow-sm">
                                This domain has been pre-authorized for demonstration purposes. Full unredacted OSINT findings, fix suggestions, and the AI synthesis report are visible to judges.
                            </p>
                        ) : isVerified ? (
                            <p className="text-gray-300 text-[15px] font-medium leading-relaxed max-w-2xl drop-shadow-sm">
                                Access to sensitive structural OSINT outputs (such as open ports, subdomain arrays, and exact CVE payloads) is fully unlocked.
                            </p>
                        ) : (
                            <p className="text-gray-400 text-[15px] font-medium leading-relaxed max-w-2xl">
                                Detailed OSINT findings and architectural metrics are partially redacted. To view full structural metrics, cryptographically verify domain ownership.
                            </p>
                        )}
                    </div>
                </div>

                {!isVerified && !isDemoMode && (
                    <div className="flex-shrink-0 pr-2">
                        <Link
                            href={`/verify/${verification.domain}`}
                            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-95 whitespace-nowrap"
                        >
                            <Shield className="w-5 h-5 drop-shadow-sm" />
                            Verify {verification.domain}
                        </Link>
                    </div>
                )}
            </div>

            {/* Check Matrix Details */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-white/5 pt-8">
                <CheckItem
                    label="TXT Validation"
                    status={isDemoMode ? 'demo' : (verification.methods?.dns_txt ? 'pass' : (isVerified ? 'pass' : 'not_checked'))}
                    icon={<FileText className="w-4 h-4" />}
                />
                <CheckItem
                    label="HTML Validation"
                    status={isDemoMode ? 'demo' : (verification.methods?.html_tag ? 'pass' : (isVerified ? 'pass' : 'not_checked'))}
                    icon={<FileImage className="w-4 h-4" />}
                />
                <CheckItem
                    label="Auth History"
                    status={isDemoMode ? 'demo' : (verification.verified ? 'pass' : 'not_checked')}
                    icon={<Clock className="w-4 h-4" />}
                />
                <CheckItem
                    label="Context Access"
                    status={isVerified ? (isDemoMode ? 'demo' : 'pass') : 'fail'}
                    icon={isVerified ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                />
            </div>
        </div>
    );
}

function CheckItem({ label, status, icon }: { label: string, status: 'pass' | 'fail' | 'not_checked' | 'demo', icon: React.ReactNode }) {
    let color = '';
    let StatusIcon = null;
    let statusText = '';
    let iconGlow = '';

    if (status === 'demo') {
        color = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        StatusIcon = CheckCircle2;
        statusText = 'Demo OK';
        iconGlow = 'drop-shadow-[0_0_5px_rgba(251,191,36,0.5)]';
    } else if (status === 'pass') {
        color = 'bg-green-500/10 text-green-400 border-green-500/20';
        StatusIcon = CheckCircle2;
        statusText = 'Verified';
        iconGlow = 'drop-shadow-[0_0_5px_rgba(74,222,128,0.5)]';
    } else if (status === 'fail') {
        color = 'bg-red-500/10 text-red-400 border-red-500/20';
        StatusIcon = XCircle;
        statusText = 'Restricted';
        iconGlow = 'drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]';
    } else {
        color = 'bg-white/5 text-gray-500 border-white/5';
        StatusIcon = Minus;
        statusText = 'Not Executed';
        iconGlow = '';
    }

    return (
        <motion.div whileHover={{ y: -2 }} className={`flex items-center justify-between p-4 rounded-xl border ${color} shadow-inner transition-transform cursor-default group hover:bg-white/[0.03]`}>
            <div className="flex items-center gap-3">
                <span className={`${iconGlow}`}>{icon}</span>
                <span className="text-sm font-bold tracking-tight text-gray-300 group-hover:text-white transition-colors">{label}</span>
            </div>
            <div className="flex items-center gap-2 opacity-90">
                <StatusIcon className={`w-4 h-4 ${iconGlow}`} />
                <span className="text-[10px] uppercase tracking-widest font-black opacity-80">{statusText}</span>
            </div>
        </motion.div>
    );
}

// simple minus icon fallback
function Minus(props: any) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
            <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
    );
}
