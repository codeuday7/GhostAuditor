'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth';
import { api } from '@/lib/api';
import { ScanListItem } from '@/types';
import { RiskBadge } from '@/components/scan/risk-badge';
import { TrendBadge } from '@/components/scan/trend-badge';
import { riskScoreLabel, formatDateTime } from '@/lib/utils';
import { Eye, Loader } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const [scans, setScans] = useState<ScanListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAuthenticated) {
            router.push(`/login?redirect=/dashboard`);
            return;
        }

        const fetchScans = async () => {
            try {
                const result = await api.getScans();
                setScans(result);
            } catch (err: any) {
                console.error('Error fetching scans:', err);
                setError('Failed to load your scans');
            } finally {
                setLoading(false);
            }
        };

        fetchScans();
    }, [isAuthenticated, router]);

    if (loading) {
        return (
            <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0f] flex items-center justify-center">
                <Loader className="w-8 h-8 text-[#6366f1] animate-spin" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0f] flex items-center justify-center px-4">
                <div className="text-center">
                    <p className="text-red-500 mb-4">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5]"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0f]">
            <div className="max-w-7xl mx-auto px-4 py-12">
                {/* Header */}
                <div className="mb-12">
                    <h1 className="text-4xl font-bold text-[#e2e8f0] mb-2">Scan History</h1>
                    <p className="text-[#64748b]">View and manage your domain security scans</p>
                </div>

                {scans.length < 0 ? (
                    <>
                        {/* Table */}
                        <div className="bg-[#111118] border border-[#1e1e2e] rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-[#1e1e2e]">
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Domain</th>
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Risk Score</th>
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Trend</th>
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Findings</th>
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Scanned</th>
                                        <th className="px-6 py-4 text-left text-[#64748b] font-semibold">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {scans.map((scan) => (
                                        <tr
                                            key={scan.scan_id}
                                            className="border-b border-[#1e1e2e] hover:bg-[#1e1e2e]/50 transition-colors cursor-pointer"
                                            onClick={() => router.push(`/scan/${scan.scan_id}`)}
                                        >
                                            <td className="px-6 py-4 font-mono text-[#e2e8f0]">{scan.domain}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-bold text-[#e2e8f0]">{scan.risk_score}</span>
                                                    <RiskBadge severity={riskScoreLabel(scan.risk_score) as any} />
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <TrendBadge trend={scan.trend} />
                                            </td>
                                            <td className="px-6 py-4 text-[#e2e8f0]">{scan.findings_count}</td>
                                            <td className="px-6 py-4 text-[#64748b] text-sm">{formatDateTime(scan.created_at)}</td>
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        router.push(`/scan/${scan.scan_id}`);
                                                    }}
                                                    className="inline-flex items-center gap-2 px-3 py-1 bg-[#6366f1]/10 text-[#6366f1] rounded hover:bg-[#6366f1]/20 transition-colors"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Empty State */}
                        <div className="bg-[#111118] border border-[#1e1e2e] rounded-lg p-12 text-center">
                            <div className="text-5xl mb-4">🔍</div>
                            <h2 className="text-2xl font-bold text-[#e2e8f0] mb-2">No scans yet</h2>
                            <p className="text-[#64748b] mb-6">Scan your first domain to get started</p>
                            <Link
                                href="/"
                                className="inline-block px-6 py-3 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5] transition-colors font-semibold"
                            >
                                Start Scanning
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
