import { requestFull, type ApiResponse } from './request'

export interface EmployeeItem {
  id: number
  employeeNo: string
  name: string
  position: string
  departmentId: number
  departmentName: string
  roleId: number
  roleName: string
  archived: boolean
}

export interface EmployeeDetail extends EmployeeItem {
  lastSalaryMonth: string
}

export type EmpStatus = 'Y' | 'N'

export interface EmployeeListParams {
  employeeNo?: string
  name?: string
  departmentId?: number | ''
  empStatus: EmpStatus
  page?: number
  pageSize?: number
}

export interface EmployeeListResult {
  items: EmployeeItem[]
  total: number
  page: number
  pageSize: number
}

export interface EmployeeCreatePayload {
  employeeNo: string
  name: string
  position: string
  departmentId: number
  roleId: number
}

export interface EmployeeUpdatePayload {
  name: string
  position: string
  departmentId: number
  roleId: number
  archived: boolean
}

interface EmployeeItemResponse {
  id: number
  employee_no: string
  name: string
  position: string | null
  department_id: number
  department_name: string | null
  role_id: number
  role_name: string | null
  emp_status: string | null
}

interface EmployeeListResponse
  extends ApiResponse<{
    items: EmployeeItemResponse[]
    total: number | null
    page: number | null
    page_size: number | null
  }> {}

interface EmployeeDetailResponse
  extends ApiResponse<EmployeeItemResponse & { last_salary_month: string | null }> {}

function toArchived(value: string | null | undefined): boolean {
  return value?.toUpperCase() === 'N'
}

function mapEmployee(item: EmployeeItemResponse): EmployeeItem {
  return {
    id: item.id,
    employeeNo: item.employee_no,
    name: item.name,
    position: item.position ?? '',
    departmentId: item.department_id,
    departmentName: item.department_name ?? '',
    roleId: item.role_id,
    roleName: item.role_name ?? '',
    archived: toArchived(item.emp_status),
  }
}

export async function fetchEmployees(params: EmployeeListParams): Promise<EmployeeListResult> {
  const query = new URLSearchParams()

  if (params.employeeNo) query.set('employee_no', params.employeeNo)
  if (params.name) query.set('name', params.name)
  if (params.departmentId !== '' && params.departmentId != null) {
    query.set('department_id', String(params.departmentId))
  }
  query.set('emp_status', params.empStatus)
  query.set('page', String(params.page ?? 1))
  query.set('page_size', String(params.pageSize ?? 20))

  const result = await requestFull<EmployeeListResponse>(`/v1/employees?${query.toString()}`, {
    successCodes: [200],
  })

  return {
    items: (result.data.items ?? []).map(mapEmployee),
    total: result.data.total ?? 0,
    page: result.data.page ?? params.page ?? 1,
    pageSize: result.data.page_size ?? params.pageSize ?? 20,
  }
}

export async function createEmployee(payload: EmployeeCreatePayload): Promise<EmployeeItem> {
  const result = await requestFull<ApiResponse<EmployeeItemResponse>>('/v1/employees', {
    method: 'POST',
    body: JSON.stringify({
      employee_no: payload.employeeNo,
      name: payload.name,
      position: payload.position,
      department_id: payload.departmentId,
      role_id: payload.roleId,
    }),
    successCodes: [200],
  })

  return mapEmployee(result.data)
}

export async function updateEmployee(
  employeeId: number,
  payload: EmployeeUpdatePayload,
): Promise<EmployeeItem> {
  const result = await requestFull<ApiResponse<EmployeeItemResponse>>(`/v1/employees/${employeeId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: payload.name,
      position: payload.position,
      department_id: payload.departmentId,
      role_id: payload.roleId,
      emp_status: payload.archived ? 'N' : 'Y',
    }),
    successCodes: [200],
  })

  return mapEmployee(result.data)
}

export async function deleteEmployee(employeeId: number): Promise<boolean> {
  const result = await requestFull<ApiResponse<{ emp_status?: string | null; id: number }>>(
    `/v1/employees/${employeeId}`,
    {
      method: 'DELETE',
      successCodes: [200],
    },
  )

  const status = result.data.emp_status
  return status == null ? true : toArchived(status)
}

export async function fetchEmployeeDetail(employeeId: number): Promise<EmployeeDetail> {
  const result = await requestFull<EmployeeDetailResponse>(`/v1/employees/${employeeId}`, {
    successCodes: [200],
  })

  return {
    ...mapEmployee(result.data),
    lastSalaryMonth: result.data.last_salary_month ?? '',
  }
}
