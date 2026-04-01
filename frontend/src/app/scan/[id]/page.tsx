'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { ScanResult } from '@/types';
import { RedactionBanner } from '@/components/layout/redaction-banner';
import { RiskGauge } from '@/components/scan/risk-gauge';
import { RiskBadge } from '@/components/scan/risk-badge';
import { TrendBadge } from '@/components/scan/trend-badge';
import { SeverityBar } from '@/components/scan/severity-bar';
import { FindingsTable } from '@/components/scan/findings-table';
import { AttackSurfaceCard } from '@/components/scan/attack-surface';
import { PredictionsPanel } from '@/components/scan/predictions-panel';
import { FixSuggestionsSection } from '@/components/scan/fix-suggestions';
import { LLMReportSection } from '@/components/scan/llm-report';
import { DomainVerificationStatus } from '@/components/scan/verification-status';
import { InsightStrip } from '@/components/scan/insight-strip';
import { OSINTDetailsCard } from '@/components/scan/osint-details';
import { RiskBreakdown } from '@/components/scan/risk-breakdown';
import { Download, ShieldCheck, RotateCw, Activity, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function ScanResultPage() {
    const params = useParams();
    const id = params.id as string;
    const scan_id = id;
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentStage, setCurrentStage] = useState(0);
    const router = useRouter();

    const stages = [
        'Validating domain and tracking ownership...',
        'Resolving DNS logic and Mail Exchange...',
        'Extracting TLS/SSL Certificates...',
        'Evaluating secure HTTP web headers...',
        'Engaging Shodan for port exposures...',
        'Enumerating subsystem attack surface...',
        'Parsing integrated threat intelligence...',
        'Calculating heuristic point scores...',
        'Synthesizing AI context reporting...'];

    // Simulate loading pipeline animation
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentStage((prev) => (prev + 1) % stages.length);
        }, 1200);
        return () => clearInterval(interval);
    }, []);

    // Fetch scan result
    useEffect(() => {
        const fetchScan = async () => {
            try {
                const result = await api.getScan(scan_id);
                setScanResult(result);
                setLoading(false);
            } catch (err: any) {
                setError(err.response?.data?.detail || 'Failed to load scan result');
                setLoading(false);
            }
        };

        fetchScan();
    }, [scan_id]);

    const handleRescan = async () => {
        if (!scanResult?.summary?.domain) return;
        setLoading(true);
        try {
            const newScan = await api.scan(scanResult.summary.domain);
            router.push(`/scan/${newScan.scan_id}`);
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to restart scan');
            setLoading(false);
        }
    };

    // Animation variants for staggered reveal
    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };
    const itemVariants: any = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
    };

    if (loading || !scanResult) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6 bg-transparent">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-xl w-full glass-panel rounded-3xl p-10 overflow-hidden relative"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 animate-[pulse_2s_ease-in-out_Infinity]"></div>
                    <div className="text-center mb-10">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                            className="inline-block p-4 bg-indigo-500/10 rounded-full mb-6 border border-indigo-500/20 shadow-[0_0_15px_rgba(79,70,229,0.2)]"
                        >
                            <Activity className="w-8 h-8 text-indigo-400" />
                        </motion.div>
                        <h1 className="text-3xl font-bold text-white mb-3 tracking-tight">Compiling Intelligence</h1>
                        <p className="text-gray-400 text-lg">Safely tracking observable OSINT infrastructure.</p>
                    </div>

                    {/* Pipeline Progress */}
                    <div className="space-y-5 relative before:absolute before:inset-0 before:ml-[15px] before:h-full before:w-px before:bg-gradient-to-b before:from-indigo-500/50 before:via-indigo-500/20 before:to-transparent">
                        {stages.map((stage, idx) => (
                            <motion.div
                                key={idx}
                                animate={{
                                    opacity: idx === currentStage ? 1 : idx < currentStage ? 0.6 : 0.3,
                                    y: idx === currentStage ? 0 : 2,
                                    scale: idx === currentStage ? 1.02 : 1,
                                }}
                                transition={{ duration: 0.4 }}
                                className="relative flex items-center gap-6"
                            >
                                {idx === currentStage && (
                                    <div className="absolute left-0 flex h-8 w-8 items-center justify-center bg-indigo-900/50 rounded-full border border-indigo-400 z-10">
                                        <motion.div
                                            className="w-3 h-3 bg-indigo-400 rounded-full shadow-[0_0_12px_rgba(99,102,241,0.8)]"
                                            animate={{ scale: [1, 1.4, 1], opacity: [1, 0.8, 1] }}
                                            transition={{ duration: 1.5, repeat: Infinity }}
                                        />
                                    </div>
                                )}
                                {idx < currentStage && (
                                    <div className="absolute left-0 flex h-8 w-8 items-center justify-center bg-green-500/20 rounded-full border border-green-500/30 z-10">
                                        <div className="w-2.5 h-2.5 bg-green-400 rounded-full shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                                    </div>
                                )}
                                {idx > currentStage && (
                                    <div className="absolute left-0 flex h-8 w-8 items-center justify-center bg-gray-800 rounded-full border border-gray-700 z-10">
                                        <div className="w-2 h-2 bg-gray-600 rounded-full" />
                                    </div>
                                )}
                                <div className="pl-12 w-full">
                                    <span className={`text-[15px] tracking-wide ${idx === currentStage ? 'text-indigo-200 font-semibold shadow-sm px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg inline-block' : idx < currentStage ? 'text-gray-300 font-medium' : 'text-gray-500 font-medium'} transition-all duration-300`}>
                                        {stage}
                                    </span>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4 bg-transparent">
                <div className="max-w-lg w-full glass-panel rounded-2xl p-8 text-center border-red-500/20">
                    <h1 className="text-3xl font-bold text-red-500 mb-4 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">Scan Failed</h1>
                    <p className="text-gray-400 mb-8 text-lg">{error}</p>
                    <button
                        onClick={() => router.push('/')}
                        className="px-8 py-3 bg-white/10 text-white font-medium rounded-xl hover:bg-white/20 transition-all border border-white/10"
                    >
                        Return Home
                    </button>
                </div>
            </div>
        );
    }

    const {
        summary = {} as any,
        findings = [],
        predictions = [],
        fixes = [],
        attack_surface = { subdomains: [], s3_buckets: [], github_repos: [], exposure_density: 0 },
        verification = { domain: '', verified: false },
        ai_report = '',
        details = undefined,
    } = scanResult ?? {};

    const DEMO_BYPASS_DOMAINS = new Set(['sanskriti.edu.in', 'demo.com']);
    const rawData = scanResult as any;
    const safeSummary = {
        domain: summary?.domain ?? scan_id,
        risk_score: summary?.risk_score ?? rawData?.risk_score ?? rawData?.score ?? 0,
        score_explanation: summary?.score_explanation ?? '',
        severity_label: summary?.severity_label ?? rawData?.severity ?? 'unknown',
        trend: summary?.trend ?? 'stable',
        verified: summary.verified ?? false,
        demo_mode: summary.demo_mode ?? DEMO_BYPASS_DOMAINS.has(summary?.domain ?? '') ?? false,
        critical_count: summary.critical_count ?? 0,
        high_count: summary.high_count ?? 0,
        medium_count: summary.medium_count ?? 0,
        low_count: summary.low_count ?? 0,
        total_findings: summary.total_findings ?? 0,
        attack_surface_assets: summary.attack_surface_assets ?? 0,
        predictions_count: summary.predictions_count ?? 0,
        created_at: summary.created_at ?? new Date().toISOString(),
    };
    // Treat demo domains as fully verified for all UI gating
    const effectivelyVerified = safeSummary.verified || safeSummary.demo_mode;

    return (
        <div className="w-full min-h-screen pb-20 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
            {/* Redaction Banner — hidden for verified and demo mode */}
            {!effectivelyVerified && <RedactionBanner domain={safeSummary.domain} />}

            {/* Premium Hero Header */}
            <div className="border-b border-white/5 bg-white/[0.02]">
                <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                        <div className="space-y-4 max-w-2xl">
                            <Link href="/" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-2">
                                <ArrowRight className="w-4 h-4 rotate-180" />
                                Back to Dashboard
                            </Link>
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full text-xs font-semibold tracking-wide uppercase shadow-[0_0_10px_rgba(74,222,128,0.1)]">
                                <ShieldCheck className="w-4 h-4" />
                                OSINT Based • Safe • Non-Intrusive
                            </div>
                            <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
                                Security Analysis Report
                            </h1>
                            <p className="text-lg text-gray-400 font-medium tracking-tight">
                                AI-powered passive intelligence gathered for <span className="text-indigo-300 font-mono bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md">{safeSummary.domain}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-4">
                            <RiskGauge score={safeSummary.risk_score} label={safeSummary.severity_label} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Sticky Action Bar */}
            <div className="sticky top-0 z-40 bg-[#060813]/80 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/20">
                <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <RiskBadge severity={safeSummary.severity_label} />
                        <TrendBadge trend={safeSummary.trend} />
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
                        <button
                            onClick={handleRescan}
                            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white/5 border border-white/10 text-gray-300 font-medium rounded-xl hover:bg-white/10 hover:text-white transition-all active:scale-95 whitespace-nowrap"
                        >
                            <RotateCw className="w-4 h-4" />
                            <span>Rescan Target</span>
                        </button>
                        <button
                            onClick={() => api.downloadReport(scan_id)}
                            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white/5 border border-white/10 text-gray-300 font-medium rounded-xl hover:bg-white/10 hover:text-white transition-all active:scale-95 whitespace-nowrap"
                        >
                            <Download className="w-4 h-4" />
                            <span>Download PDF</span>
                        </button>
                        {safeSummary.demo_mode ? (
                            <span className="flex items-center gap-2 px-5 py-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.2)] whitespace-nowrap text-sm">
                                <ShieldCheck className="w-4 h-4" />
                                ✓ VERIFIED (DEMO MODE)
                            </span>
                        ) : !safeSummary.verified && (
                            <Link
                                href={`/verify/${safeSummary.domain}`}
                                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-[0_0_15px_rgba(79,70,229,0.4)] transition-all active:scale-95 whitespace-nowrap"
                            >
                                Verify Ownership
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content Dashboard */}
            <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="max-w-6xl mx-auto px-6 py-12 space-y-12"
            >
                {/* Insight Strip */}
                <motion.div variants={itemVariants}>
                    <InsightStrip summary={safeSummary} />
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-10">
                        {/* Structural Analysis */}
                        <motion.section variants={itemVariants}>
                            <h2 className="text-2xl font-bold text-white mb-6 tracking-tight flex items-center gap-2">
                                <span className="w-1.5 h-6 bg-indigo-500 rounded-full inline-block shadow-[0_0_10px_rgba(79,70,229,0.5)]"></span>
                                Structural Analysis
                            </h2>
                            <OSINTDetailsCard details={details} verified={effectivelyVerified} domain={safeSummary.domain} />
                        </motion.section>

                        {/* Security Findings */}
                        <motion.section variants={itemVariants}>
                            <h2 className="text-2xl font-bold text-white mb-6 tracking-tight flex items-center gap-2">
                                <span className="w-1.5 h-6 bg-orange-500 rounded-full inline-block shadow-[0_0_10px_rgba(249,115,22,0.5)]"></span>
                                Security Findings
                            </h2>
                            <FindingsTable findings={findings} verified={effectivelyVerified} domain={safeSummary.domain} />
                        </motion.section>

                        {/* Threat Forecast */}
                        {(predictions?.length ?? 0) > 0 && (
                            <motion.section variants={itemVariants}>
                                <h2 className="text-2xl font-bold text-white mb-6 tracking-tight flex items-center gap-2">
                                    <span className="w-1.5 h-6 bg-purple-500 rounded-full inline-block shadow-[0_0_10px_rgba(168,85,247,0.5)]"></span>
                                    Threat Forecast
                                </h2>
                                <PredictionsPanel predictions={predictions} verified={effectivelyVerified} domain={safeSummary.domain} />
                            </motion.section>
                        )}

                        {/* Fix Suggestions */}
                        {(fixes?.length ?? 0) > 0 && (
                            <motion.section variants={itemVariants}>
                                <h2 className="text-2xl font-bold text-white mb-6 tracking-tight flex items-center gap-2">
                                    <span className="w-1.5 h-6 bg-green-500 rounded-full inline-block shadow-[0_0_10px_rgba(34,197,94,0.5)]"></span>
                                    Remediation Plan
                                </h2>
                                <FixSuggestionsSection fixes={fixes} verified={effectivelyVerified} domain={safeSummary.domain} />
                            </motion.section>
                        )}
                    </div>
                    
                    <div className="space-y-10">
                        {/* Risk Breakdown Heuristics */}
                        <div className="sticky top-28 space-y-8">
                            <motion.div variants={itemVariants}>
                                <RiskBreakdown summary={safeSummary} details={details} />
                            </motion.div>
                            
                            {/* Distribution */}
                            <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
                                <h3 className="text-lg font-bold text-white mb-5 tracking-tight">Severity Distribution</h3>
                                <SeverityBar
                                    critical={safeSummary.critical_count}
                                    high={safeSummary.high_count}
                                    medium={safeSummary.medium_count}
                                    low={safeSummary.low_count}
                                />
                            </motion.div>

                            {/* Attack Surface */}
                            <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6 hover:-translate-y-1 transition-transform duration-300">
                                <h3 className="text-lg font-bold text-white mb-5 tracking-tight">Exposed Assets Overview</h3>
                                <AttackSurfaceCard attackSurface={attack_surface} />
                            </motion.div>
                        </div>
                    </div>
                </div>

                {/* AI Report Section */}
                {ai_report && (
                    <motion.section variants={itemVariants} className="mt-16">
                        <LLMReportSection report={ai_report} verified={effectivelyVerified} domain={safeSummary.domain} />
                    </motion.section>
                )}

                {/* Verification Status Context */}
                <motion.section variants={itemVariants}>
                    <DomainVerificationStatus verification={verification} />
                </motion.section>
                
                {/* Global Explicit Disclaimer */}
                <motion.div variants={itemVariants} className="pt-16 pb-8 text-center border-t border-white/10 mt-16">
                    <p className="text-sm text-gray-500 max-w-2xl mx-auto leading-relaxed">
                        This analysis is based strictly on publicly available OSINT (Open-Source Intelligence) data. No intrusive scanning, exploitation, or brute-force behavior was performed. GhostAuditor relies on observing structural signals passively.
                    </p>
                </motion.div>
            </motion.div>
        </div>
    );
}
