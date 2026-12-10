import { requestFull, type ApiResponse } from './request'

export interface DepartmentItem {
  id: number
  name: string
  headcount: number
  createTime: string
}

export interface DepartmentListResult {
  items: DepartmentItem[]
  total: number
  page: number
  pageSize: number
}

interface DepartmentItemResponse {
  id: number
  name: string
  headcount: number | null
  create_time: string | null
}

interface DepartmentListResponse
  extends ApiResponse<{
    items: DepartmentItemResponse[]
    total: number | null
    page: number | null
    page_size: number | null
  }> {}

export async function fetchDepartments(page = 1, pageSize = 20): Promise<DepartmentListResult> {
  const result = await requestFull<DepartmentListResponse>(
    `/v1/departments?page=${page}&page_size=${pageSize}`,
    { successCodes: [200] },
  )

  return {
    items: (result.data.items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      headcount: item.headcount ?? 0,
      createTime: item.create_time ?? '',
    })),
    total: result.data.total ?? 0,
    page: result.data.page ?? page,
    pageSize: result.data.page_size ?? pageSize,
  }
}

export interface DepartmentMutationResult {
  id: number
  name: string
}

interface DepartmentMutationResponse extends ApiResponse<{ id: number; name: string }> {}

export async function createDepartment(name: string): Promise<DepartmentMutationResult> {
  const result = await requestFull<DepartmentMutationResponse>('/v1/departments', {
    method: 'POST',
    body: JSON.stringify({ name }),
    successCodes: [200],
  })

  return { id: result.data.id, name: result.data.name }
}

export async function updateDepartment(
  departmentId: number,
  name: string,
): Promise<DepartmentMutationResult> {
  const result = await requestFull<DepartmentMutationResponse>(
    `/v1/departments/${departmentId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ name }),
      successCodes: [200],
    },
  )

  return { id: result.data.id, name: result.data.name }
}

export async function deleteDepartment(departmentId: number): Promise<boolean> {
  const result = await requestFull<ApiResponse<{ deleted: boolean }>>(
    `/v1/departments/${departmentId}`,
    {
      method: 'DELETE',
      successCodes: [200],
    },
  )

  return result.data.deleted ?? true
}

export interface DepartmentDetail {
  id: number
  name: string
  headcount: number
  createTime: string
  salaryTotal: number
  anomalyEmployees: number
  month: string
}

interface DepartmentDetailResponse
  extends ApiResponse<{
    id: number
    name: string
    create_time: string | null
    headcount: number | null
    salary_total: number | null
    anomaly_employees: number | null
    month: string | null
  }> {}

export async function fetchDepartmentDetail(
  departmentId: number,
  month: string,
): Promise<DepartmentDetail> {
  const result = await requestFull<DepartmentDetailResponse>(
    `/v1/departments/${departmentId}?month=${encodeURIComponent(month)}`,
    { successCodes: [200] },
  )

  return {
    id: result.data.id,
    name: result.data.name,
    headcount: result.data.headcount ?? 0,
    createTime: result.data.create_time ?? '',
    salaryTotal: result.data.salary_total ?? 0,
    anomalyEmployees: result.data.anomaly_employees ?? 0,
    month: result.data.month ?? month,
  }
}
