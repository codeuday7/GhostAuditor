'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth';
import { api } from '@/lib/api';
import { VerificationMethod } from '@/types';
import { Copy, CopyCheck, Check, Loader, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function VerifyDomainPage() {
    const params = useParams();
    const domain = params.domain as string;
    const router = useRouter();
    const { isAuthenticated } = useAuth();

    const [step, setStep] = useState<'method' | 'instructions' | 'confirm' | 'success'>('method');
    const [selectedMethod, setSelectedMethod] = useState<VerificationMethod | null>(null);
    const [verifyToken, setVerifyToken] = useState('');
    const [instructions, setInstructions] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');

    useEffect(() => {
        if (!isAuthenticated) {
            router.push(`/login?redirect=/verify/${domain}`);
        }
    }, [isAuthenticated, router, domain]);

    const methods = [
        {
            id: 'dns' as VerificationMethod,
            name: 'DNS TXT Record',
            icon: '🌐',
            description: 'Add a TXT record to your domain',
            difficulty: 'Medium',
        },
        {
            id: 'html' as VerificationMethod,
            name: 'HTML File',
            icon: '📄',
            description: 'Upload an HTML file to the root',
            difficulty: 'Easy',
        },
        {
            id: 'email' as VerificationMethod,
            name: 'Email Verification',
            icon: '📧',
            description: 'Verify via email sent to domain admin',
            difficulty: 'Easy',
        },
    ];

    const handleMethodSelect = async (method: VerificationMethod) => {
        setSelectedMethod(method);
        setLoading(true);
        setError('');

        try {
            const response = await api.startVerify(domain, method);
            setVerifyToken(response.token);
            setInstructions(response.instruction);
            setStep('instructions');
        } catch (err: any) {
            console.error('Error starting verification:', err);
            setError(err.response?.data?.detail || 'Failed to start verification');
        } finally {
            setLoading(false);
        }
    };

    const handleCopyInstructions = () => {
        navigator.clipboard.writeText(instructions);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleConfirmVerification = async () => {
        setLoading(true);
        setError('');

        try {
            let result: any = null;
            switch (selectedMethod) {
                case 'dns':
                    result = await api.confirmVerifyDns(domain, verifyToken);
                    break;
                case 'html':
                    result = await api.confirmVerifyHtml(domain, verifyToken);
                    break;
                case 'email':
                    result = await api.confirmVerifyEmail(domain, email, verificationCode);
                    break;
                default:
                    setError('No verification method selected');
                    setLoading(false);
                    return;
            }

            if (result && result.verified) {
                setStep('success');
            } else {
                setError('Verification failed. Please check your setup and try again.');
            }
        } catch (err: any) {
            console.error('Error confirming verification:', err);
            setError(err.response?.data?.detail || 'Verification failed');
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-[#060813] to-[#0a0b12] text-gray-200">
            <div className="max-w-2xl mx-auto px-4 py-12">
                <button
                    onClick={() => router.back()}
                    className="mb-8 px-4 py-2 border border-white/5 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl transition-all shadow-inner flex items-center gap-2 font-medium active:scale-95"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Report
                </button>

                <div className="mb-8">
                    <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight drop-shadow-md">Verify {domain}</h1>
                    <p className="text-gray-400 font-medium">Prove ownership to unlock full security report and remediation steps</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-between mb-12 glass-panel p-4 rounded-2xl border-white/5 shadow-inner">
                    {['method', 'instructions', 'confirm', 'success'].map((s, idx) => (
                        <React.Fragment key={s}>
                            <div
                                className={`w-12 h-12 rounded-full flex items-center justify-center font-bold transition-all shadow-lg ${step === s
                                        ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)] border-2 border-indigo-400'
                                        : ['method', 'instructions', 'confirm'].indexOf(step) >= idx
                                            ? 'bg-green-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.3)]'
                                            : 'bg-white/5 text-gray-500 border border-white/10'
                                    }`}
                            >
                                {['method', 'instructions', 'confirm'].indexOf(step) > idx ? <Check className="w-6 h-6" /> : idx + 1}
                            </div>
                            {idx < 3 && (
                                <div
                                    className={`flex-1 h-1.5 mx-2 rounded-full ${['method', 'instructions', 'confirm'].indexOf(step) > idx ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-white/5 border border-white/5'
                                        }`}
                                />
                            )}
                        </React.Fragment>
                    ))}
                </div>

                {/* Step 1: Method Selection */}
                {step === 'method' && (
                    <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-white mb-6">Choose Verification Method</h2>
                        {methods.map((method) => (
                            <button
                                key={method.id}
                                onClick={() => handleMethodSelect(method.id)}
                                className={`w-full p-6 rounded-2xl border-2 transition-all text-left shadow-lg ${selectedMethod === method.id
                                        ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_20px_rgba(79,70,229,0.2)]'
                                        : 'glass-panel border-white/5 hover:border-indigo-500/50 hover:bg-white/[0.03]'
                                    }`}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-5">
                                        <div className="p-3 bg-white/5 rounded-xl border border-white/10 shadow-inner">
                                            <span className="text-3xl drop-shadow-md">{method.icon}</span>
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-white tracking-tight">{method.name}</h3>
                                            <p className="text-gray-400 text-[15px] font-medium mt-1">{method.description}</p>
                                        </div>
                                    </div>
                                    <span
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest shadow-inner ${method.difficulty === 'Easy'
                                                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                                : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                            }`}
                                    >
                                        {method.difficulty}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {/* Step 2: Instructions */}
                {step === 'instructions' && selectedMethod && (
                    <div className="space-y-6">
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                            {selectedMethod === 'dns' && 'Add DNS TXT Record'}
                            {selectedMethod === 'html' && 'Upload HTML File'}
                            {selectedMethod === 'email' && 'Verify Email'}
                        </h2>

                        <div className="glass-panel border-white/5 rounded-2xl p-8 shadow-xl">
                            {selectedMethod === 'email' ? (
                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-bold tracking-wide uppercase text-gray-400 mb-3">
                                            Admin Email Address
                                        </label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="admin@example.com"
                                            className="w-full px-5 py-3.5 bg-[#060813]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-inner transition-all"
                                        />
                                    </div>
                                    <p className="text-[15px] text-gray-400 font-medium">A verification link will be sent to this email address.</p>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    <p className="text-gray-300 text-[15px] font-medium">Copy the following instruction and complete the setup:</p>
                                    <div className="relative">
                                        <pre className="bg-[#060813]/80 border border-white/10 shadow-inner p-5 rounded-xl text-[15px] text-gray-300 overflow-x-auto font-mono custom-scrollbar">
                                            {instructions}
                                        </pre>
                                        <button
                                            onClick={handleCopyInstructions}
                                            className="absolute top-3 right-3 p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all active:scale-95 shadow-sm"
                                        >
                                            {copied ? (
                                                <CopyCheck className="w-5 h-5 text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.5)]" />
                                            ) : (
                                                <Copy className="w-5 h-5 text-gray-400" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => setStep('confirm')}
                            className="w-full py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-all font-bold text-lg shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-95"
                        >
                            I've Completed the Setup
                        </button>
                    </div>
                )}

                {/* Step 3: Confirm */}
                {step === 'confirm' && selectedMethod === 'email' && (
                    <div className="space-y-6">
                        <h2 className="text-2xl font-bold text-white tracking-tight">Enter Verification Code</h2>

                        <div className="glass-panel border-white/5 rounded-2xl p-8 space-y-5 shadow-xl">
                            <div>
                                <label className="block text-sm font-bold tracking-wide uppercase text-gray-400 mb-3">
                                    Verification Code
                                </label>
                                <input
                                    type="text"
                                    value={verificationCode}
                                    onChange={(e) => setVerificationCode(e.target.value)}
                                    placeholder="Enter the code from your email"
                                    className="w-full px-5 py-3.5 bg-[#060813]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-inner transition-all font-mono"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="p-5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-medium shadow-inner">
                                {error}
                            </div>
                        )}

                        <button
                            onClick={handleConfirmVerification}
                            disabled={loading}
                            className="w-full py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-all font-bold text-lg shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                        >
                            {loading && <Loader className="w-5 h-5 animate-spin" />}
                            {loading ? 'Verifying...' : 'Complete Verification'}
                        </button>
                    </div>
                )}

                {/* Step 3: Confirm (DNS/HTML) */}
                {step === 'confirm' && selectedMethod !== 'email' && (
                    <div className="space-y-6">
                        <h2 className="text-2xl font-bold text-white tracking-tight">Verify Setup</h2>

                        <p className="text-gray-400 font-medium text-[15px] p-6 glass-panel rounded-2xl border-white/5">
                            Once you've completed the setup above, click the button below to verify your domain ownership. Our systems will check to ensure the cryptographic marker is present.
                        </p>

                        {error && (
                            <div className="p-5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-medium shadow-inner">
                                {error}
                            </div>
                        )}

                        <button
                            onClick={handleConfirmVerification}
                            disabled={loading}
                            className="w-full py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-all font-bold text-lg shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                        >
                            {loading && <Loader className="w-5 h-5 animate-spin" />}
                            {loading ? 'Verifying...' : 'Verify Ownership'}
                        </button>
                    </div>
                )}

                {/* Step 4: Success */}
                {step === 'success' && (
                    <div className="text-center space-y-8 glass-panel border-green-500/30 p-12 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.15)] relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50"></div>
                        
                        <div className="w-24 h-24 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center mx-auto shadow-[inset_0_0_20px_rgba(34,197,94,0.2)]">
                            <span className="text-5xl drop-shadow-[0_0_15px_rgba(34,197,94,0.5)]">✅</span>
                        </div>
                        
                        <div>
                            <h2 className="text-4xl font-extrabold text-green-400 tracking-tight drop-shadow-md mb-3">Domain Verified!</h2>
                            <p className="text-gray-300 text-lg font-medium leading-relaxed max-w-sm mx-auto">
                                Congratulations! You've successfully verified ownership of <span className="text-white font-bold">{domain}</span>.
                                <br /><br />
                                You now have access to full security insights and architectural views.
                            </p>
                        </div>

                        <div className="space-y-4 max-w-xs mx-auto pt-4">
                            <button
                                onClick={() => router.back()}
                                className="w-full py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-all font-bold text-base shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-95 flex items-center justify-center gap-2"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Return to Report
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
