import type {
  ComplianceSummary,
  DriftRecord,
  FindingRecord,
  HealthResponse,
  IamAttackPath,
  PolicyRule,
  ScanSummary,
} from "./types";

const envApiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE = envApiBase !== undefined ? envApiBase : "http://127.0.0.1:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export const api = {
  baseUrl: API_BASE,
  health: () => request<HealthResponse>("/api/health"),
  resetSeed: () => request<{ status: string; details: unknown }>("/api/lab/reset-seed", { method: "POST" }),
  simulateDrift: () => request<{ status: string; details: unknown }>("/api/lab/simulate-drift", { method: "POST" }),
  runScan: (includeVulnerableTf = false) =>
    request<ScanSummary>(`/api/scans/run?include_vulnerable_tf=${includeVulnerableTf}`, {
      method: "POST",
    }),
  listScans: () => request<ScanSummary[]>("/api/scans"),
  getScan: (id: number) => request<ScanSummary>(`/api/scans/${id}`),
  getFindings: (id: number) => request<FindingRecord[]>(`/api/scans/${id}/findings`),
  getDrift: (id: number) => request<DriftRecord[]>(`/api/scans/${id}/drift`),
  getIamPaths: (id: number) => request<IamAttackPath[]>(`/api/scans/${id}/iam-paths`),
  getCompliance: (id: number) => request<ComplianceSummary>(`/api/scans/${id}/compliance`),
  getSarif: (id: number) => request<Record<string, unknown>>(`/api/scans/${id}/sarif`),
  getPolicies: () => request<PolicyRule[]>("/api/policies"),
};
