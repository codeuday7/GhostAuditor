'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContextType } from '@/types';
import { authLogin, authRegister, clearAuth, getUsername, getToken } from '@/lib/auth';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [username, setUsername] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check if user is already logged in via localStorage
        if (typeof window !== 'undefined') {
            const storedToken = localStorage.getItem('ghost_token');
            const storedUsername = localStorage.getItem('ghost_username');
            if (storedToken && storedUsername) {
                setToken(storedToken);
                setUsername(storedUsername);
            }
        }
        setIsLoading(false);
    }, []);

    const login = async (username: string, password: string) => {
        try {
            await authLogin(username, password);
            setToken(getToken());
            setUsername(username);
        } catch (error) {
            throw error;
        }
    };

    const register = async (username: string, password: string) => {
        try {
            await authRegister(username, password);
            setToken(getToken());
            setUsername(username);
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        clearAuth();
        setToken(null);
        setUsername(null);
    };

    const value: AuthContextType = {
        token,
        username,
        isAuthenticated: !!token,
        login,
        register,
        logout,
    };

    if (isLoading) {
        return (
            <div className="h-screen bg-[#0a0a0f] flex items-center justify-center">
                <div className="animate-pulse">
                    <div className="text-2xl font-bold text-[#e2e8f0]">GhostAuditor</div>
                </div>
            </div>
        );
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
