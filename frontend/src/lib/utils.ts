import { Severity, TrendType } from '@/types';

export const severityColors: Record<Severity, { bg: string; text: string; border: string }> = {
    critical: { bg: 'bg-red-500/10', text: 'text-red-500', border: 'border-red-500/50' },
    high: { bg: 'bg-orange-500/10', text: 'text-orange-500', border: 'border-orange-500/50' },
    medium: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', border: 'border-yellow-500/50' },
    low: { bg: 'bg-green-500/10', text: 'text-green-500', border: 'border-green-500/50' },
    info: { bg: 'bg-slate-500/10', text: 'text-slate-500', border: 'border-slate-500/50' },
};

export const severityHex: Record<Severity, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
    info: '#64748b',
};

export const riskScoreColor = (score: number): { color: string; level: Severity } => {
    if (score <= 20) return { color: '#22c55e', level: 'low' };
    if (score <= 40) return { color: '#eab308', level: 'medium' };
    if (score <= 70) return { color: '#f97316', level: 'high' };
    return { color: '#ef4444', level: 'critical' };
};

export const riskScoreLabel = (score: number): string => {
    if (score <= 20) return 'LOW';
    if (score <= 40) return 'MEDIUM';
    if (score <= 70) return 'HIGH';
    return 'CRITICAL';
};

export const trendIcon = (trend: TrendType): { icon: string; color: string } => {
    switch (trend) {
        case 'increasing':
            return { icon: '↑', color: '#ef4444' };
        case 'stable':
            return { icon: '→', color: '#eab308' };
        case 'low':
            return { icon: '↓', color: '#22c55e' };
        default:
            return { icon: '→', color: '#64748b' };
    }
};

export const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

export const formatDateTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return formatDate(dateString);
};

export const maskValue = (value: string, visibleChars: number = 4): string => {
    if (value.length <= visibleChars * 2) {
        return value;
    }
    return value.slice(0, visibleChars) + '*'.repeat(value.length - visibleChars * 2) + value.slice(-visibleChars);
};

export const isValidDomain = (domain: string): boolean => {
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return domainRegex.test(domain) && domain.includes('.');
};

export const getSourceIcon = (source: string): string => {
    switch (source) {
        case 'github':
            return '🐙';
        case 'dns':
            return '🌐';
        case 's3':
            return '☁️';
        case 'crtsh':
            return '🔐';
        default:
            return '📄';
    }
};

export const getSeverityBadgeClass = (severity: Severity): string => {
    const classes = severityColors[severity];
    return `px-3 py-1 rounded-full text-sm font-medium ${classes.bg} ${classes.text}`;
};

export const cn = (...classes: (string | undefined | false)[]): string => {
    return classes.filter(Boolean).join(' ');
};
