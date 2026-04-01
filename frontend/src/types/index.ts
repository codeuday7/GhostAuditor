export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type TrendType = 'increasing' | 'stable' | 'low';
export type VerificationMethod = 'dns' | 'html' | 'email';
export type Priority = 'p1' | 'p2' | 'p3';

export interface AuthResponse {
    access_token: string;
    token_type: string;
}

export interface ScanListItem {
    scan_id: string;
    domain: string;
    risk_score: number;
    findings_count: number;
    created_at: string;
    trend: TrendType;
}

export interface Finding {
    id: string;
    source: 'github' | 'dns' | 'crtsh' | 's3';
    type: string;
    severity: Severity;
    value: string; // masked value like "AKIA****MPLE"
    confidence: number; // 0-100
    discovered_at: string;
    tags: string[];
    context: FindingContext;
}

export interface FindingContext {
    masked_value: string; // e.g., "AKIA****MPLE"
    full_value?: string; // only if verified
    exposure_type?: string;
    asset_type?: string;
    remediation_link?: string;
    confidence_label?: string;
    port?: number | string;
    proof?: string;
    severity?: string;
    tags?: string[];
    redacted?: boolean;
}

export interface Prediction {
    id: string;
    threat: string;
    probability: number; // 0-100
    confidence: number; // 0-100
    evidence: string[];
    reasoning?: string;
}

export interface FixSuggestion {
    id: string;
    priority: Priority;
    title: string;
    description: string;
    finding_type: string;
    severity: Severity;
    code_snippet?: string;
}

export interface AttackSurface {
    subdomains: string[];
    s3_buckets: string[];
    github_repos: string[];
    exposure_density: number; // findings per asset
}

export interface VerificationStatus {
    domain: string;
    verified: boolean;
    method?: VerificationMethod;
    http_status?: number;
    resolved_ips?: string[];
    email_enabled?: boolean;
    response_time?: number; // ms
    methods?: {
        dns_txt?: boolean;
        html_tag?: boolean;
        email?: boolean;
    };
}

export interface InsightSummary {
    domain: string;
    risk_score: number;
    score_explanation: string;
    severity_label: Severity;
    trend: TrendType;
    verified: boolean;
    /** True when this domain is pre-authorized in the demo bypass whitelist */
    demo_mode?: boolean;
    critical_count: number;
    high_count: number;
    medium_count: number;
    low_count: number;
    total_findings: number;
    attack_surface_assets: number;
    predictions_count: number;
    created_at: string;
}

export interface OSINTDetails {
    ssl?: {
        valid?: boolean;
        issuer?: string;
        expires?: string;
        days_left?: number;
        error?: string;
    };
    headers?: {
        status_code?: number;
        missing_headers?: string[];
        missing_count?: number;
        server?: string;
    };
    subdomains?: {
        subdomains?: string[];
        count?: number;
    };
    exposure?: {
        open_ports?: number[];
        services?: string[];
        count?: number;
    };
}

export interface ScanResult {
    scan_id: string;
    summary: InsightSummary;
    findings: Finding[];
    predictions: Prediction[];
    fixes: FixSuggestion[];
    attack_surface: AttackSurface;
    verification: VerificationStatus;
    ai_report: string; // markdown content
    details?: OSINTDetails; // Structural OSINT Data
    status: 'pending' | 'running' | 'completed' | 'failed';
}

export interface VerifyStartResponse {
    token: string;
    instruction: string;
    verify_url?: string;
}

export interface VerifyStatusResponse {
    domain: string;
    verified: boolean;
    method?: VerificationMethod;
}

export interface AuthContextType {
    token: string | null;
    username: string | null;
    isAuthenticated: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (username: string, password: string) => Promise<void>;
    logout: () => void;
}

export interface SeverityColorMap {
    critical: string;
    high: string;
    medium: string;
    low: string;
    info: string;
}
