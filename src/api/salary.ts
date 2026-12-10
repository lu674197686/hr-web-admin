import { requestFull, type ApiResponse } from './request'

export interface SalaryItem {
  id: number
  employeeId: number
  employeeCode: string
  employeeName: string
  departmentId: number
  departmentName: string
  month: string
  amount: number
}

export interface SalaryListParams {
  employeeCode?: string
  departmentId?: number | ''
  month?: string
  minAmount?: number | ''
  maxAmount?: number | ''
  page?: number
  pageSize?: number
}

export interface SalaryListResult {
  items: SalaryItem[]
  total: number
  page: number
  pageSize: number
  totalAmount: number
}

export interface SalaryCreatePayload {
  employeeCode: string
  month: string
  amount: number
}

interface SalaryItemResponse {
  id: number
  employee_id: number
  employee_no: string
  name: string
  department_id: number
  department_name: string | null
  month: string
  amount: number | string | null
}

interface SalaryListResponse
  extends ApiResponse<{
    items: SalaryItemResponse[]
    total: number | null
    page: number | null
    page_size: number | null
    total_amount: number | string | null
  }> {}

interface SalaryMutationResponse
  extends ApiResponse<{
    sal_id: number
    employee_code: string
    department_id: number
    month: string
    amount: number | string | null
  }> {}

function mapSalary(item: SalaryItemResponse): SalaryItem {
  return {
    id: item.id,
    employeeId: item.employee_id,
    employeeCode: item.employee_no,
    employeeName: item.name,
    departmentId: item.department_id,
    departmentName: item.department_name ?? '',
    month: item.month,
    amount: Number(item.amount ?? 0),
  }
}

export async function fetchSalaries(params: SalaryListParams): Promise<SalaryListResult> {
  const query = new URLSearchParams()

  if (params.employeeCode) query.set('emp_code', params.employeeCode)
  if (params.departmentId !== '' && params.departmentId != null) {
    query.set('department_id', String(params.departmentId))
  }
  if (params.month) query.set('month', params.month)
  if (params.minAmount !== '' && params.minAmount != null) {
    query.set('min_amount', String(params.minAmount))
  }
  if (params.maxAmount !== '' && params.maxAmount != null) {
    query.set('max_amount', String(params.maxAmount))
  }
  query.set('page', String(params.page ?? 1))
  query.set('page_size', String(params.pageSize ?? 20))

  const result = await requestFull<SalaryListResponse>(`/v1/salaries?${query.toString()}`, {
    successCodes: [200],
  })

  return {
    items: (result.data.items ?? []).map(mapSalary),
    total: result.data.total ?? 0,
    page: result.data.page ?? params.page ?? 1,
    pageSize: result.data.page_size ?? params.pageSize ?? 20,
    totalAmount: Number(result.data.total_amount ?? 0),
  }
}

export async function createSalary(payload: SalaryCreatePayload): Promise<number> {
  const result = await requestFull<SalaryMutationResponse>('/v1/salaries', {
    method: 'POST',
    body: JSON.stringify({
      emp_code: payload.employeeCode,
      month: payload.month,
      amount: payload.amount,
    }),
    successCodes: [200],
  })

  return result.data.sal_id
}

export async function updateSalary(
  employeeCode: string,
  month: string,
  amount: number,
): Promise<number> {
  const result = await requestFull<SalaryMutationResponse>(
    `/v1/salaries/${encodeURIComponent(employeeCode)}?month=${encodeURIComponent(month)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
      successCodes: [200],
    },
  )

  return result.data.sal_id
}

export async function deleteSalary(employeeCode: string, month: string): Promise<void> {
  await requestFull<ApiResponse<Record<string, never>>>(
    `/v1/salaries/${encodeURIComponent(employeeCode)}?month=${encodeURIComponent(month)}`,
    {
      method: 'DELETE',
      successCodes: [200],
    },
  )
}

export interface SalarySummaryDepartment {
  departmentId: number
  name: string
  headcount: number
  totalAmount: number
}

export interface SalarySummary {
  month: string
  items: SalarySummaryDepartment[]
  totalAmount: number
}

interface SalarySummaryResponse
  extends ApiResponse<{
    month: string | null
    items: {
      department_id: number
      name: string
      headcount: number | null
      total_amount: number | string | null
    }[]
    total_amount: number | string | null
  }> {}

export async function fetchSalarySummary(
  month: string,
  departmentId: number,
): Promise<SalarySummary> {
  const query = new URLSearchParams({ month, department_id: String(departmentId) })
  const result = await requestFull<SalarySummaryResponse>(
    `/v1/salaries/summary?${query.toString()}`,
    { successCodes: [200] },
  )

  return {
    month: result.data.month ?? month,
    items: (result.data.items ?? []).map((item) => ({
      departmentId: item.department_id,
      name: item.name,
      headcount: item.headcount ?? 0,
      totalAmount: Number(item.total_amount ?? 0),
    })),
    totalAmount: Number(result.data.total_amount ?? 0),
  }
}
