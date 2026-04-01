'use client';

import React from 'react';
import { Lock } from 'lucide-react';
import Link from 'next/link';

interface RedactionBannerProps {
    domain: string;
}

export function RedactionBanner({ domain }: RedactionBannerProps) {
    return (
        <div className="w-full bg-yellow-500/10 border-b border-yellow-500/50 px-4 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                    <Lock className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                    <p className="text-sm text-yellow-500">
                        You are viewing a limited public view of this scan. Verify ownership of{' '}
                        <span className="font-mono font-bold">{domain}</span> to unlock masked values, fix
                        suggestions, and the full AI report.
                    </p>
                </div>
                <Link
                    href={`/verify/${domain}`}
                    className="px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-400 transition-colors font-medium text-sm whitespace-nowrap"
                >
                    Verify Now
                </Link>
            </div>
        </div>
    );
}
