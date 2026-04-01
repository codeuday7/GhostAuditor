'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Globe, Database, BookOpen, AlertCircle } from 'lucide-react';
import { AttackSurface } from '@/types';

export function AttackSurfaceCard({ attackSurface }: { attackSurface: AttackSurface | undefined }) {
    if (!attackSurface) return null;

    const sections = [
        {
            title: 'Subdomains',
            count: attackSurface.subdomains?.length || 0,
            icon: <Globe className="w-5 h-5 text-indigo-400" />,
            items: attackSurface.subdomains,
            bgColor: 'bg-indigo-500/10 border-indigo-500/30',
            textColor: 'text-indigo-300',
            shadow: 'shadow-[0_0_15px_rgba(79,70,229,0.1)]'
        },
        {
            title: 'S3 Buckets',
            count: attackSurface.s3_buckets?.length || 0,
            icon: <Database className="w-5 h-5 text-orange-400" />,
            items: attackSurface.s3_buckets,
            bgColor: 'bg-orange-500/10 border-orange-500/30',
            textColor: 'text-orange-300',
            shadow: 'shadow-[0_0_15px_rgba(249,115,22,0.1)]'
        },
        {
            title: 'GitHub Repos',
            count: attackSurface.github_repos?.length || 0,
            icon: <BookOpen className="w-5 h-5 text-gray-400" />,
            items: attackSurface.github_repos,
            bgColor: 'bg-white/5 border-white/10',
            textColor: 'text-gray-300',
            shadow: ''
        },
    ];

    return (
        <div className="space-y-4">
            {sections.map((section, idx) => (
                <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`p-4 rounded-xl border transition-all duration-300 ${section.bgColor} hover:bg-white/[0.03] ${section.shadow}`}
                >
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#060813]/60 rounded-lg shadow-inner border border-white/5">
                                {section.icon}
                            </div>
                            <h3 className={`font-bold tracking-tight ${section.textColor}`}>{section.title}</h3>
                        </div>
                        <span className="px-3 py-1 bg-[#060813]/80 rounded-full text-xs font-bold border border-white/10 text-gray-300">
                            {section.count} {section.count === 1 ? 'Asset' : 'Assets'}
                        </span>
                    </div>

                    {section.count > 0 ? (
                        <div className="flex flex-wrap gap-2 mt-2">
                            {section.items?.map((item, i) => (
                                <span
                                    key={i}
                                    className="px-3 py-1.5 bg-[#0a0b12] text-gray-400 text-xs rounded-md font-mono border border-white/10 shadow-inner truncate max-w-full hover:bg-white/5 transition-colors"
                                >
                                    {item}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                            <AlertCircle className="w-4 h-4" />
                            <span>No exposed physical assets detected in this category.</span>
                        </div>
                    )}
                </motion.div>
            ))}
        </div>
    );
}
