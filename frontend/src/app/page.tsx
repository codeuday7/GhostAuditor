'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth';
import Link from 'next/link';
import { isValidDomain } from '@/lib/utils';
import { api } from '@/lib/api';
import { Code2, Shield, Eye, Zap } from 'lucide-react';

export default function LandingPage() {
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!domain.trim()) {
      setError('Please enter a domain');
      return;
    }

    if (!isValidDomain(domain)) {
      setError('Please enter a valid domain');
      return;
    }

    setLoading(true);
    try {
      const result = await api.scan(domain);
      router.push(`/scan/${result.scan_id}`);
    } catch (err: any) {
      console.error('Scan error:', err);
      setError(err.response?.data?.detail || 'Failed to start scan');
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Code2,
      title: 'GitHub Secrets',
      description: 'Detect exposed credentials, tokens, and API keys in public repositories',
    },
    {
      icon: Shield,
      title: 'DNS Analysis',
      description: 'Identify misconfigurations, subdomain takeovers, and DNS poisoning risks',
    },
    {
      icon: Eye,
      title: 'S3 Exposure',
      description: 'Find publicly accessible AWS S3 buckets with sensitive data',
    },
    {
      icon: Zap,
      title: 'AI Report',
      description: 'Get actionable insights powered by Gemini 2.0 Flash',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Scan',
      description: 'Enter your domain and let GhostAuditor scan across multiple OSINT sources',
    },
    {
      num: '02',
      title: 'Analyze',
      description: 'Our AI engine correlates findings and identifies attack vectors',
    },
    {
      num: '03',
      title: 'Report',
      description: 'Get a comprehensive security report with fixes and remediation steps',
    },
  ];

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden px-4 py-12">
        {/* Animated grid background container (fades at edges) */}
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,white,transparent_80%)]">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(99,102,241,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.1)_1px,transparent_1px)] bg-[size:50px_50px] opacity-30 animate-grid" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          {/* Cyber Command Headline */}
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-400 to-indigo-400 mb-6 leading-[1.1] font-mono tracking-tight cursor-default">
            Your Attack Surface is Public. Audit it Before They Do.
          </h1>
          <p className="text-lg md:text-xl text-[#94a3b8] mb-16 max-w-2xl mx-auto font-mono">
            AI-powered OSINT engines detect GitHub secrets, DNS misconfigs, S3 exposure, and vulnerable infrastructure.
            <br />
            <span className="text-cyan-400 font-semibold drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">Identify threats in milliseconds.</span>
          </p>

          {/* Scan Form */}
          <form onSubmit={handleScan} className="max-w-xl mx-auto mb-8 relative">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="enter target domain..."
                className="scan-input flex-1 px-5 py-4 rounded-lg text-white placeholder-slate-500 font-mono"
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-pulse px-8 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-lg hover:from-indigo-500 hover:to-violet-500 transition-all font-bold disabled:opacity-50 shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:shadow-[0_0_32px_rgba(79,70,229,0.65)]"
              >
                {loading ? 'Initializing...' : 'Scan Now'}
              </button>
            </div>
            {error && <p className="text-red-400 text-sm mt-3 font-mono bg-red-500/10 inline-block px-3 py-1 rounded border border-red-500/20">{error}</p>}
          </form>

          {/* Demo hint */}
          <p className="text-sm text-[#64748b] font-mono">
            Or test the engine with{' '}
            <button
              type="button"
              onClick={() => setDomain('demo.com')}
              className="text-cyan-400 hover:text-cyan-300 font-medium border-b border-cyan-500/30 hover:border-cyan-400 transition-colors"
            >
              demo.com
            </button>
          </p>
        </div>

        {/* System Status Bar (Bottom Fixed to Hero) */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 glass-panel px-6 py-2 rounded-full flex items-center gap-6 font-mono text-xs text-slate-300 whitespace-nowrap shadow-[0_0_25px_rgba(0,0,0,0.5)] border-white/10">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span>AI Engine: Online</span>
          </div>
          <div className="w-px h-3 bg-white/20" />
          <div className="flex items-center gap-2 text-cyan-400">
            <Zap className="w-3 h-3" />
            <span>Latency: 24ms</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-6xl mx-auto px-4 py-20 relative z-10">
        <h2 className="text-3xl font-bold font-mono text-white text-center mb-12">
          Comprehensive Security Intelligence
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="glass-panel rounded-xl p-6 group hover:border-indigo-500/50 hover:shadow-[0_0_25px_rgba(79,70,229,0.15)] transition-all duration-300 cursor-default"
            >
               <div className="w-10 h-10 rounded bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-indigo-500/20 transition-all duration-300">
                  <feature.icon className="w-5 h-5 text-indigo-400 group-hover:text-cyan-400 transition-colors" />
               </div>
              <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-[#e2e8f0] text-center mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, idx) => (
            <div
              key={step.num}
              className="relative"
            >
              <div className="flex flex-col items-center text-center">
                <div className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#6366f1] to-[#4f46e5] mb-4 font-mono">
                  {step.num}
                </div>
                <h3 className="text-xl font-bold text-[#e2e8f0] mb-2">{step.title}</h3>
                <p className="text-[#64748b]">{step.description}</p>
              </div>
              {idx < steps.length - 1 && (
                <div className="hidden md:block absolute top-16 -right-4 w-8 h-0.5 bg-gradient-to-r from-[#6366f1] to-transparent" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-[#6366f1]/10 to-[#4f46e5]/10 border-y border-[#1e1e2e] px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-[#e2e8f0] mb-4">
            Unlock Full Insights
          </h2>
          <p className="text-[#64748b] mb-8">
            Verify your domain to unlock masked values, fix suggestions, and the complete AI-powered security report.
          </p>
          {!isAuthenticated ? (
            <Link
              href="/register"
              className="inline-block px-8 py-3 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5] transition-colors font-bold"
            >
              Get Started
            </Link>
          ) : (
            <p className="text-[#64748b]">
              Verified domain owners get full access to all security insights.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
