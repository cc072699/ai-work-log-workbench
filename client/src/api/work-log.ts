import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  WorkLog,
  WorkLogListRequest,
  WorkLogListResponse,
  CreateWorkLogRequest,
  UpdateWorkLogRequest,
  DailyOverview,
  AnalysisReport,
} from '@shared/api.interface';

const BASE = '/api/work-logs';

export async function getWorkLogs(
  params: WorkLogListRequest,
): Promise<WorkLogListResponse> {
  const { data } = await axiosForBackend.get<WorkLogListResponse>(BASE, {
    params,
  });
  return data;
}

export async function getWorkLog(id: string): Promise<WorkLog> {
  const { data } = await axiosForBackend.get<WorkLog>(`${BASE}/${id}`);
  return data;
}

export async function createWorkLog(
  data: CreateWorkLogRequest,
): Promise<WorkLog> {
  const res = await axiosForBackend.post<WorkLog>(BASE, data);
  return res.data;
}

export async function updateWorkLog(
  id: string,
  data: UpdateWorkLogRequest,
): Promise<WorkLog> {
  const res = await axiosForBackend.patch<WorkLog>(`${BASE}/${id}`, data);
  return res.data;
}

export async function deleteWorkLog(id: string): Promise<void> {
  await axiosForBackend.delete(`${BASE}/${id}`);
}

export async function getDailyOverview(date?: string): Promise<DailyOverview> {
  const { data } = await axiosForBackend.get<DailyOverview>(
    `${BASE}/stats/daily`,
    { params: date ? { date } : undefined },
  );
  return data;
}

export async function getAnalysisReport(params?: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<AnalysisReport> {
  const { data } = await axiosForBackend.get<AnalysisReport>(
    `${BASE}/analysis`,
    { params },
  );
  return data;
}
