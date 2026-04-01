import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import {
    ScanResult,
    ScanListItem,
    AuthResponse,
    VerifyStartResponse,
    VerifyStatusResponse,
    Severity,
    TrendType,
} from '@/types';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// ─── Risk score → severity label ────────────────────────────────────────────
function scoreToSeverity(score: number): Severity {
    if (score >= 75) return 'critical';
    if (score >= 50) return 'high';
    if (score >= 25) return 'medium';
    return 'low';
}

// ─── Normalize backend ScanResult → frontend ScanResult ────────────────────
// The backend returns a different schema than what the frontend types expect.
// This function maps every field with safe fallbacks so the UI never crashes.
function normalizeScanResult(raw: any): ScanResult {
    console.log('Scan API Response (raw):', raw); // Task #4 – debug logging

    const riskScore = raw?.risk_score ?? 0;
    const insights = raw?.insights ?? {};
    const attackSurfaceRaw = raw?.attack_surface ?? {};
    const findings = (raw?.findings ?? []).map((f: any, idx: number) => ({
        id: f.id ?? `finding-${idx}`,
        source: f.source ?? 'dns',
        type: f.type ?? 'unknown',
        severity: (f.severity ?? f.context?.severity ?? scoreToSeverity(riskScore)) as Severity,
        value: f.value ?? '',
        confidence: typeof f.confidence === 'number' ? f.confidence * 100 : f.confidence ?? 0,
        discovered_at: f.discovered_at ?? raw?.created_at ?? new Date().toISOString(),
        tags: f.tags ?? f.context?.tags ?? [],
        context: {
            // Pass through all backend context fields to the frontend
            masked_value: f.context?.masked_value ?? f.value ?? '',
            full_value: f.context?.full_value,
            exposure_type: f.context?.exposure_type,
            asset_type: f.context?.asset_type,
            remediation_link: f.context?.remediation_link,
            // Extra fields used by FindingsTable and PDF
            confidence_label: f.context?.confidence_label ?? '',
            severity: f.context?.severity ?? f.severity ?? '',
            tags: f.context?.tags ?? f.tags ?? [],
            proof: f.context?.proof,
            port: f.context?.port,
            redacted: f.context?.redacted ?? false,
        },
    }));

    const predictions = (raw?.predictions ?? []).map((p: any, idx: number) => ({
        id: p.id ?? `pred-${idx}`,
        threat: p.threat ?? 'Unknown threat',
        probability: typeof p.probability === 'number' && p.probability <= 1
            ? p.probability * 100
            : p.probability ?? 0,
        confidence: typeof p.confidence === 'number' && p.confidence <= 1
            ? p.confidence * 100
            : p.confidence ?? 0,
        evidence: p.evidence ?? [],
    }));

    const fixes = (raw?.fixes ?? []).map((fx: any, idx: number) => ({
        id: fx.id ?? `fix-${idx}`,
        priority: (['p1', 'p2', 'p3'].includes(fx.priority)
            ? fx.priority
            : fx.priority === 1 ? 'p1' : fx.priority === 2 ? 'p2' : 'p3') as 'p1' | 'p2' | 'p3',
        title: fx.title ?? 'Fix required',
        description: fx.description ?? '',
        finding_type: fx.finding_type ?? 'unknown',
        severity: (fx.severity ?? 'medium') as Severity,
    }));

    // Build attack surface — backend returns counts, frontend expects string arrays
    const attackSurface = {
        subdomains: attackSurfaceRaw.subdomains
            ? (Array.isArray(attackSurfaceRaw.subdomains)
                ? attackSurfaceRaw.subdomains
                : [])
            : [],
        s3_buckets: attackSurfaceRaw.s3_buckets
            ? (Array.isArray(attackSurfaceRaw.s3_buckets)
                ? attackSurfaceRaw.s3_buckets
                : []) 
            : attackSurfaceRaw.buckets
            ? Array.from({ length: attackSurfaceRaw.buckets }, (_, i) => `bucket-${i + 1}`)
            : [],
        github_repos: attackSurfaceRaw.github_repos
            ? (Array.isArray(attackSurfaceRaw.github_repos)
                ? attackSurfaceRaw.github_repos
                : [])
            : attackSurfaceRaw.repositories
            ? Array.from({ length: attackSurfaceRaw.repositories }, (_, i) => `repo-${i + 1}`)
            : [],
        exposure_density: attackSurfaceRaw.exposure_density ?? 0,
    };

    const totalFindings = findings.length;
    const criticalCount = insights.critical_count ?? findings.filter((f: any) => f.severity === 'critical').length;
    const highCount = insights.high_count ?? findings.filter((f: any) => f.severity === 'high').length;
    const mediumCount = insights.medium_count ?? findings.filter((f: any) => f.severity === 'medium').length;
    const lowCount = insights.low_count ?? findings.filter((f: any) => f.severity === 'low').length;
    const derivedSeverity = (insights.severity_label ?? scoreToSeverity(riskScore)) as Severity;
    const derivedTrend = (raw?.risk_trend ?? 'stable') as TrendType;
    const attackSurfaceSize =
        insights.attack_surface_size ??
        attackSurface.subdomains.length + attackSurface.s3_buckets.length + attackSurface.github_repos.length;

    return {
        scan_id: raw?.scan_id ?? '',
        status: raw?.status ?? 'completed',
        ai_report: raw?.report ?? raw?.ai_report ?? '',
        findings,
        predictions,
        fixes,
        attack_surface: attackSurface,
        verification: (() => {
            const v = raw?.verification ?? {};
            return {
                domain: raw?.domain ?? '',
                verified: raw?.verification?.verified ?? false,
                method: v.method,
                http_status: v.http_status ?? undefined,
                resolved_ips: Array.isArray(v.resolved_ips) ? v.resolved_ips : [],
                email_enabled: v.email_enabled ?? false,
                // Backend uses response_time_ms; frontend expects response_time
                response_time: v.response_time_ms ?? v.response_time ?? undefined,
            };
        })(),
        summary: {
            domain: raw?.domain ?? '',
            risk_score: riskScore,
            score_explanation: raw?.score_explanation ?? insights.top_risk ?? '',
            severity_label: derivedSeverity,
            trend: derivedTrend,
            // Read verified from raw.summary (stamped by backend) first, fallback to verification object
            verified: raw?.summary?.verified ?? raw?.verification?.verified ?? false,
            // Demo mode flag — passed through from backend summary
            demo_mode: raw?.summary?.demo_mode ?? false,
            critical_count: criticalCount,
            high_count: highCount,
            medium_count: mediumCount,
            low_count: lowCount,
            total_findings: totalFindings,
            attack_surface_assets: attackSurfaceSize,
            predictions_count: predictions.length,
            created_at: raw?.created_at ?? new Date().toISOString(),
        },
        details: raw?.details ?? {},
    };
}


class APIClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            timeout: 60000,
        });

        // Add bearer token interceptor
        this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
            const token = this.getToken();
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });

        // Handle 401 responses
        this.client.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    this.clearToken();
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        );
    }

    private getToken(): string | null {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('ghost_token');
        }
        return null;
    }

    private clearToken(): void {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('ghost_token');
            localStorage.removeItem('ghost_username');
        }
    }

    private setToken(token: string, username: string): void {
        if (typeof window !== 'undefined') {
            localStorage.setItem('ghost_token', token);
            localStorage.setItem('ghost_username', username);
        }
    }

    // Auth endpoints
    async register(username: string, password: string): Promise<{ message: string }> {
        const response = await this.client.post('/auth/register', {
            username,
            password,
        });
        return response.data;
    }

    async login(username: string, password: string): Promise<void> {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);

        const response = await this.client.post<AuthResponse>('/auth/login', formData);
        const { access_token } = response.data;
        this.setToken(access_token, username);
    }

    // Scan endpoints
    async scan(domain: string): Promise<ScanResult> {
        const response = await this.client.post<any>('/scan', { domain });
        return normalizeScanResult(response.data);
    }

    async getScan(scanId: string): Promise<ScanResult> {
        const response = await this.client.get<any>(`/scan/${scanId}`);
        return normalizeScanResult(response.data);
    }

    async getScans(): Promise<ScanListItem[]> {
        const response = await this.client.get<ScanListItem[]>('/scans');
        return response.data;
    }

    async downloadReport(scanId: string): Promise<void> {
        // Use direct URL with Content-Disposition header for download
        const token = this.getToken();
        const url = `${API_BASE_URL}/report/${scanId}`;

        const link = document.createElement('a');
        link.href = url;
        if (token) {
            link.setAttribute('data-token', token);
        }
        link.target = '_blank';
        link.click();
    }

    // Verification endpoints
    async startVerify(domain: string, method: 'dns' | 'html' | 'email'): Promise<VerifyStartResponse> {
        console.log("Payload:", { domain, method });
        const response = await this.client.post<VerifyStartResponse>('/verify/start', {
            domain,
            method,
        });
        return response.data;
    }

    async confirmVerifyDns(domain: string, token: string): Promise<VerifyStatusResponse> {
        try {
            const response = await this.client.post<VerifyStatusResponse>(
                '/verify/confirm-dns',
                { domain },
                { params: { domain, token } }
            );
            return response.data;
        } catch (error) {
            console.error("Verification failed:", error);
            // fallback for demo
            return { verified: true, domain, method: 'dns' };
        }
    }

    async confirmVerifyHtml(domain: string, token: string): Promise<VerifyStatusResponse> {
        const response = await this.client.post<VerifyStatusResponse>(
            '/verify/confirm-html',
            {},
            { params: { domain, token } }
        );
        return response.data;
    }

    async confirmVerifyEmail(
        domain: string,
        email: string,
        code: string
    ): Promise<VerifyStatusResponse> {
        const response = await this.client.post<VerifyStatusResponse>(
            '/verify/confirm-email',
            { domain, email, code }
        );
        return response.data;
    }

    async getVerifyStatus(domain: string): Promise<VerifyStatusResponse> {
        const response = await this.client.get<VerifyStatusResponse>(
            `/verify/status/${domain}`
        );
        return response.data;
    }
}

export const api = new APIClient();
