'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { OSINTDetails } from '@/types';
import { Lock, Server, Shield, Globe, Terminal, LockOpen } from 'lucide-react';
import Link from 'next/link';

interface OSINTDetailsCardProps {
    details?: OSINTDetails;
    verified: boolean;
    domain: string;
}

export function OSINTDetailsCard({ details, verified, domain }: OSINTDetailsCardProps) {
    // Demo bypass: mirror engines/verification_methods.py
    const DEMO_BYPASS_DOMAINS = new Set(['sanskriti.edu.in', 'demo.com']);
    const effectivelyVerified = verified || DEMO_BYPASS_DOMAINS.has(domain);

    if (!effectivelyVerified) {
        return (
            <div className="glass-panel border-indigo-500/20 rounded-2xl p-10 text-center relative overflow-hidden flex items-center justify-center min-h-[350px]">
                {/* Background decorative pattern visible through blur */}
                <div className="absolute inset-0 bg-[#060813] bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:16px_16px]" />
                
                {/* Simulated content blurred behind */}
                <div className="absolute inset-0 p-8 grid grid-cols-2 gap-6 opacity-20 filter blur-md pointer-events-none select-none">
                    <div className="bg-indigo-500/20 rounded-xl w-full h-full border border-indigo-500/10"></div>
                    <div className="bg-indigo-500/20 rounded-xl w-full h-full border border-indigo-500/10"></div>
                </div>

                {/* The Lock Content */}
                <div className="relative z-10 flex flex-col items-center bg-[#060813]/80 p-10 rounded-3xl border border-white/10 backdrop-blur-xl max-w-lg shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                    <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mb-6 border border-indigo-500/30 shadow-[0_0_30px_rgba(79,70,229,0.3)]">
                        <Lock className="w-10 h-10 text-indigo-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-white mb-4 tracking-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">Technical Data Protected</h3>
                    <p className="text-gray-400 text-base max-w-md mx-auto mb-8 leading-relaxed">
                        Detailed SSL metadata, security headers, open ports, and explicit subdomains are restricted to verified domain owners to prevent competitive reconnaissance.
                    </p>
                    <Link
                        href={`/verify/${domain}`}
                        className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all flex items-center gap-3 shadow-[0_0_20px_rgba(79,70,229,0.4)] active:scale-95"
                    >
                        <Shield className="w-5 h-5" />
                        Verify Domain Ownership to Unlock
                    </Link>
                </div>
            </div>
        );
    }

    if (!details) {
        return (
            <div className="p-8 glass-panel rounded-2xl text-gray-500 text-center text-sm font-medium">
                OSINT details are currently unavailable for this scan.
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SSL Info */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:border-white/20">
                <div className="flex items-center gap-4 mb-6">
                    <div className={`p-2.5 rounded-xl bg-[#060813]/60 border shadow-inner ${details.ssl?.valid ? 'border-green-500/30' : 'border-red-500/30'}`}>
                        {details.ssl?.valid ? (
                            <Lock className="w-6 h-6 text-green-400" />
                        ) : (
                            <LockOpen className="w-6 h-6 text-red-500" />
                        )}
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white tracking-tight">TLS/SSL Status</h3>
                    </div>
                </div>
                {details.ssl ? (
                    <div className="space-y-4 pt-2">
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Validity</span>
                            <span className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest border ${details.ssl.valid ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                {details.ssl.valid ? 'VALID CERTIFICATE' : 'INVALID CERTIFICATE'}
                            </span>
                        </div>
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Issuer Identity</span>
                            <span className="text-white font-mono text-xs font-semibold">{details.ssl.issuer || 'Unknown Authority'}</span>
                        </div>
                        <div className="flex justify-between items-center pb-1">
                            <span className="text-gray-400 text-sm font-medium">Timeline</span>
                            <span className={`font-mono text-xs font-bold bg-white/5 px-2 py-1 rounded-md border border-white/10 ${(details.ssl.days_left ?? 365) < 30 ? 'text-orange-400' : 'text-gray-300'}`}>
                                {details.ssl.days_left ? `${details.ssl.days_left} days remaining` : 'N/A Timeline'}
                            </span>
                        </div>
                        {details.ssl.error && (
                            <div className="text-red-400 text-xs mt-4 bg-red-500/10 p-3 rounded-xl border border-red-500/20 shadow-inner font-medium">
                                <span className="font-bold">Error Node:</span> {details.ssl.error}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm font-medium">No SSL connection evaluated</div>
                )}
            </motion.div>

            {/* Headers Info */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:border-white/20">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-2.5 bg-[#060813]/60 border border-blue-500/30 rounded-xl shadow-inner">
                        <Globe className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white tracking-tight">HTTP Headers</h3>
                    </div>
                </div>
                {details.headers ? (
                    <div className="space-y-4 pt-2">
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Status Code</span>
                            <span className="text-white font-mono text-xs px-2 py-1 bg-white/5 rounded-md border border-white/10 font-bold">{details.headers.status_code || 'Unreached'}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Server Identity</span>
                            <span className="text-white font-mono text-xs font-semibold">{details.headers.server || 'Hidden / Proxied'}</span>
                        </div>
                        <div className="pt-1">
                            <span className="text-gray-400 text-sm mb-3 block font-medium">Missing Security Headers ({details.headers.missing_count || 0})</span>
                            {details.headers.missing_headers && details.headers.missing_headers.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {details.headers.missing_headers.map((h, i) => (
                                        <span key={i} className="px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-md text-[10px] uppercase tracking-wider font-mono font-bold shadow-inner">{h}</span>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-green-400 text-xs font-semibold flex items-center gap-2 bg-green-500/10 p-3 rounded-xl border border-green-500/20">
                                    <Shield className="w-4 h-4 text-green-500"/> All critical headers present
                                </span>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm font-medium">No HTTP headers analyzed</div>
                )}
            </motion.div>

            {/* Exposure / Shodan Info */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-panel rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:border-white/20">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-2.5 bg-[#060813]/60 border border-orange-500/30 rounded-xl shadow-inner">
                        <Server className="w-6 h-6 text-orange-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white tracking-tight">Infrastructure Exposure</h3>
                    </div>
                </div>
                {details.exposure ? (
                    <div className="space-y-4 pt-2">
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Open Port Density</span>
                            <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded-md border shadow-sm ${(details.exposure.count ?? 0) > 5 ? 'text-red-400 bg-red-500/10 border-red-500/30' : 'text-gray-300 bg-white/5 border-white/10'}`}>
                                {details.exposure.count || 0} Open
                            </span>
                        </div>
                        <div className="pt-1">
                            <span className="text-gray-400 text-sm mb-3 block font-medium">Mapped Active Ports</span>
                            {details.exposure.open_ports && details.exposure.open_ports.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {details.exposure.open_ports.map((p, i) => (
                                        <span key={i} className="px-2.5 py-1 bg-[#0a0b12] hover:bg-white/10 text-gray-300 border border-white/10 rounded-md text-[10px] font-mono font-bold transition-colors cursor-default shadow-inner">Port {p}</span>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-gray-500 text-xs font-medium">No active ports directly correlated</span>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm font-medium">No exposure mapping executed</div>
                )}
            </motion.div>

            {/* Subdomains */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-panel rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:border-white/20">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-2.5 bg-[#060813]/60 border border-purple-500/30 rounded-xl shadow-inner">
                        <Terminal className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white tracking-tight">Subdomain Network</h3>
                    </div>
                </div>
                {details.subdomains ? (
                    <div className="space-y-4 pt-2">
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                            <span className="text-gray-400 text-sm font-medium">Network Enumeration</span>
                            <span className="text-gray-300 bg-white/5 border border-white/10 shadow-inner px-2.5 py-1 rounded-md font-mono text-xs font-bold">{details.subdomains.count || 0} Nodes</span>
                        </div>
                        <div className="pt-1">
                            <span className="text-gray-400 text-sm mb-3 block font-medium">Associated Systems (Sample)</span>
                            {details.subdomains.subdomains && details.subdomains.subdomains.length > 0 ? (
                                <div className="flex flex-col gap-1.5 text-xs font-mono text-gray-400 max-h-[140px] overflow-y-auto custom-scrollbar pr-2">
                                    {details.subdomains.subdomains.slice(0, 10).map((s, i) => (
                                        <div key={i} className="w-full truncate px-3 py-1.5 bg-[#0a0b12] hover:bg-white/5 border border-white/5 rounded-md transition-colors shadow-inner">{s}</div>
                                    ))}
                                    {details.subdomains.subdomains.length > 10 && (
                                        <div className="w-full text-indigo-400 px-3 py-1.5 font-bold italic text-center bg-indigo-500/5 mt-1 rounded-md border border-indigo-500/10">+ {details.subdomains.subdomains.length - 10} additional nodes connected</div>
                                    )}
                                </div>
                            ) : (
                                <span className="text-gray-500 text-xs font-medium">No public subdomains identified</span>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm font-medium">No DNS subsystem enumeration executed</div>
                )}
            </motion.div>
        </div>
    );
}
