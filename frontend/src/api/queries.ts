import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

// Metrics queries
export function useOverviewMetrics() {
  return useQuery({
    queryKey: ['overview-metrics'],
    queryFn: () => apiClient.get('/metrics/overview'),
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

export function useMarketMetrics() {
  return useQuery({
    queryKey: ['market-metrics'],
    queryFn: () => apiClient.get('/metrics/markets'),
    refetchInterval: 30000,
  });
}

export function useReimbursementHistory(days: number = 30) {
  return useQuery({
    queryKey: ['reimbursement-history', days],
    queryFn: () => apiClient.get(`/metrics/reimbursement-history?days=${days}`),
  });
}

export function useAPRTrends(days: number = 7) {
  return useQuery({
    queryKey: ['apr-trends', days],
    queryFn: () => apiClient.get(`/metrics/apr-trends?days=${days}`),
  });
}

// Borrowers queries
export function useBorrowers() {
  return useQuery({
    queryKey: ['borrowers'],
    queryFn: () => apiClient.get('/borrowers'),
  });
}

export function useBorrowerDetails(address: string) {
  return useQuery({
    queryKey: ['borrower', address],
    queryFn: () => apiClient.get(`/borrowers/${address}`),
    enabled: !!address,
  });
}

// Reimbursements queries
export function useReimbursements(params?: {
  startDate?: string;
  endDate?: string;
  status?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['reimbursements', params],
    queryFn: () => {
      const queryString = new URLSearchParams(params as any).toString();
      return apiClient.get(`/reimbursements?${queryString}`);
    },
  });
}

export function useReimbursementStats(days: number = 30) {
  return useQuery({
    queryKey: ['reimbursement-stats', days],
    queryFn: () => apiClient.get(`/reimbursements/stats?days=${days}`),
  });
}

// Alerts queries
export function useUnresolvedAlerts() {
  return useQuery({
    queryKey: ['unresolved-alerts'],
    queryFn: () => apiClient.get('/alerts/unresolved'),
    refetchInterval: 30000,
  });
}

export function useRecentAlerts(limit: number = 50) {
  return useQuery({
    queryKey: ['recent-alerts', limit],
    queryFn: () => apiClient.get(`/alerts/recent?limit=${limit}`),
  });
}

export function useAlertCounts() {
  return useQuery({
    queryKey: ['alert-counts'],
    queryFn: () => apiClient.get('/alerts/counts'),
    refetchInterval: 30000,
  });
}

