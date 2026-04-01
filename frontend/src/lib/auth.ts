import { AuthContextType } from '@/types';
import { api } from './api';

export function getToken(): string | null {
    if (typeof window !== 'undefined') {
        return localStorage.getItem('ghost_token');
    }
    return null;
}

export function getUsername(): string | null {
    if (typeof window !== 'undefined') {
        return localStorage.getItem('ghost_username');
    }
    return null;
}

export function clearAuth(): void {
    if (typeof window !== 'undefined') {
        localStorage.removeItem('ghost_token');
        localStorage.removeItem('ghost_username');
    }
}

export async function authLogin(
    username: string,
    password: string
): Promise<void> {
    try {
        await api.login(username, password);
    } catch (error: any) {
        console.error('Login failed:', error);
        throw error;
    }
}

export async function authRegister(
    username: string,
    password: string
): Promise<void> {
    try {
        await api.register(username, password);
        // Auto-login after registration
        await api.login(username, password);
    } catch (error: any) {
        console.error('Registration failed:', error);
        throw error;
    }
}

export function isAuthenticated(): boolean {
    return getToken() !== null;
}
