import { requestFull, type ApiResponse } from './request'

export interface AttendanceItem {
  id: number
  employeeCode: string
  employeeName: string
  departmentId: number
  departmentName: string
  date: string
  status: string
}

export interface AttendanceListParams {
  employeeCode?: string
  departmentId?: number | ''
  dateFrom?: string
  dateTo?: string
  status?: string
  page?: number
  pageSize?: number
}

export interface AttendanceListResult {
  items: AttendanceItem[]
  total: number
  page: number
  pageSize: number
}

export interface AttendanceCreatePayload {
  employeeCode: string
  date: string
  status: string
}

interface AttendanceItemResponse {
  id: number
  employee_no?: string | null
  name?: string | null
  employee_code?: string | null
  employee_name?: string | null
  department_id: number
  department_name?: string | null
  date: string
  status: string
}

interface AttendanceListResponse
  extends ApiResponse<{
    items: AttendanceItemResponse[]
    total: number | null
    page: number | null
    page_size: number | null
  }> {}

function mapAttendance(item: AttendanceItemResponse): AttendanceItem {
  return {
    id: item.id,
    employeeCode: item.employee_no ?? item.employee_code ?? '',
    employeeName: item.name ?? item.employee_name ?? '',
    departmentId: item.department_id,
    departmentName: item.department_name ?? '',
    date: item.date,
    status: item.status,
  }
}

export async function fetchAttendances(
  params: AttendanceListParams,
): Promise<AttendanceListResult> {
  const query = new URLSearchParams()

  if (params.employeeCode) query.set('emp_code', params.employeeCode)
  if (params.departmentId !== '' && params.departmentId != null) {
    query.set('department_id', String(params.departmentId))
  }
  if (params.dateFrom) query.set('date_from', params.dateFrom)
  if (params.dateTo) query.set('date_to', params.dateTo)
  if (params.status) query.set('status', params.status)
  query.set('page', String(params.page ?? 1))
  query.set('page_size', String(params.pageSize ?? 20))

  const result = await requestFull<AttendanceListResponse>(
    `/v1/attendance-records?${query.toString()}`,
    { successCodes: [200] },
  )

  return {
    items: (result.data.items ?? []).map(mapAttendance),
    total: result.data.total ?? 0,
    page: result.data.page ?? params.page ?? 1,
    pageSize: result.data.page_size ?? params.pageSize ?? 20,
  }
}

export async function createAttendance(payload: AttendanceCreatePayload): Promise<number> {
  const result = await requestFull<ApiResponse<AttendanceItemResponse>>(
    '/v1/attendance-records',
    {
      method: 'POST',
      body: JSON.stringify({
        emp_code: payload.employeeCode,
        date: payload.date,
        status: payload.status,
      }),
      successCodes: [200],
    },
  )

  return result.data.id
}

export async function updateAttendance(recordId: number, status: string): Promise<void> {
  await requestFull<ApiResponse<AttendanceItemResponse>>(
    `/v1/attendance-records/${recordId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      successCodes: [200],
    },
  )
}

export async function deleteAttendance(recordId: number): Promise<void> {
  await requestFull<ApiResponse<{ deleted: boolean }>>(
    `/v1/attendance-records/${recordId}`,
    {
      method: 'DELETE',
      successCodes: [200],
    },
  )
}

export async function fetchAttendanceDetail(recordId: number): Promise<AttendanceItem> {
  const result = await requestFull<ApiResponse<AttendanceItemResponse>>(
    `/v1/attendance-records/${recordId}`,
    { successCodes: [200] },
  )

  return mapAttendance(result.data)
}
