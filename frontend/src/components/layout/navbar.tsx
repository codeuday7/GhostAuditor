'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/auth';
import { useRouter } from 'next/navigation';
import { Ghost, Menu, X } from 'lucide-react';
import { useState } from 'react';

export function Navbar() {
    const { isAuthenticated, username, logout } = useAuth();
    const router = useRouter();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        router.push('/');
        setIsMenuOpen(false);
    };

    return (
        <nav className="sticky top-0 z-50 backdrop-blur-md bg-[#0a0a0f]/80 border-b border-[#1e1e2e]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-2">
                    <Ghost className="w-6 h-6 text-[#6366f1]" />
                    <span className="text-xl font-bold text-[#e2e8f0] font-mono">GhostAuditor</span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden md:flex items-center gap-8">
                    <Link href="/" className="text-[#e2e8f0] hover:text-[#6366f1] transition-colors">
                        Home
                    </Link>
                    {isAuthenticated && (
                        <Link href="/dashboard" className="text-[#e2e8f0] hover:text-[#6366f1] transition-colors">
                            Dashboard
                        </Link>
                    )}
                </div>

                {/* Auth Section Desktop */}
                <div className="hidden md:flex items-center gap-4">
                    {isAuthenticated ? (
                        <>
                            <span className="text-[#64748b]">{username}</span>
                            <button
                                onClick={handleLogout}
                                className="px-4 py-2 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5] transition-colors font-medium"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="text-[#e2e8f0] hover:text-[#6366f1] transition-colors"
                            >
                                Login
                            </Link>
                            <Link
                                href="/register"
                                className="px-4 py-2 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5] transition-colors font-medium"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="md:hidden text-[#e2e8f0]"
                >
                    {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
            </div>

            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className="md:hidden border-t border-[#1e1e2e] bg-[#111118]">
                    <div className="px-4 py-3 space-y-3">
                        <Link href="/" className="block text-[#e2e8f0] hover:text-[#6366f1]">
                            Home
                        </Link>
                        {isAuthenticated && (
                            <Link href="/dashboard" className="block text-[#e2e8f0] hover:text-[#6366f1]">
                                Dashboard
                            </Link>
                        )}
                        {isAuthenticated ? (
                            <>
                                <div className="text-[#64748b] py-2">{username}</div>
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-4 py-2 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5]"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link href="/login" className="block px-4 py-2 text-[#e2e8f0] hover:text-[#6366f1]">
                                    Login
                                </Link>
                                <Link
                                    href="/register"
                                    className="block px-4 py-2 bg-[#6366f1] text-[#e2e8f0] rounded-lg hover:bg-[#4f46e5]"
                                >
                                    Register
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
