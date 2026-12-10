import { requestFull, type ApiResponse } from './request'

export interface ReportOverview {
  salaryTotal: number
  departmentCount: number
  headcount: number
  anomalyEmployees: number
}

export interface DepartmentHeadcount {
  deptName: string
  headcount: number
}

export interface DepartmentSalary {
  deptName: string
  amountSum: number
}

export interface AttendanceMonthly {
  normal: number
  late: number
  absent: number
  totalRecords: number
  recordCount: number
  anomalyRate: number
}

export interface AttendanceAnomaly {
  recordId: number
  empCode: string
  departmentName: string
  deptId: number
  recordDate: string
  status: string
}

export interface AttendanceAnomaliesResult {
  records: AttendanceAnomaly[]
  employeeCount: number
  recordCount: number
  total: number
  page: number
  pageSize: number
}

const SUCCESS_CODES = [200, 2000]

interface ReportOverviewResponse {
  salary_total: number | null
  department_count: number | null
  headcount: number | null
  anomaly_employees: number | null
}

export async function fetchReportOverview(month: string): Promise<ReportOverview> {
  const result = await requestFull<ApiResponse<ReportOverviewResponse>>(
    `/v1/reports/overview?month=${encodeURIComponent(month)}`,
    { successCodes: SUCCESS_CODES },
  )
  const data = result.data

  return {
    salaryTotal: data.salary_total ?? 0,
    departmentCount: data.department_count ?? 0,
    headcount: data.headcount ?? 0,
    anomalyEmployees: data.anomaly_employees ?? 0,
  }
}

interface DepartmentHeadcountItem {
  department_id: number
  name: string
  headcount: number | null
}

interface DepartmentHeadcountResponse {
  month: string
  items: DepartmentHeadcountItem[]
  total: number | null
}

export async function fetchDepartmentHeadcount(month: string): Promise<DepartmentHeadcount[]> {
  const result = await requestFull<ApiResponse<DepartmentHeadcountResponse>>(
    `/v1/reports/department-headcount?month=${encodeURIComponent(month)}`,
    { successCodes: SUCCESS_CODES },
  )

  return (result.data.items ?? []).map((item) => ({
    deptName: item.name,
    headcount: item.headcount ?? 0,
  }))
}

interface DepartmentSalaryItem {
  department_id: number
  name: string
  total_amount: number | null
  avg_amount: number | null
  headcount: number | null
}

interface DepartmentSalaryResponse {
  month: string
  items: DepartmentSalaryItem[]
  total_amount: number | null
}

export async function fetchDepartmentSalary(month: string): Promise<DepartmentSalary[]> {
  const result = await requestFull<ApiResponse<DepartmentSalaryResponse>>(
    `/v1/reports/salary-by-department?month=${encodeURIComponent(month)}`,
    { successCodes: SUCCESS_CODES },
  )

  return (result.data.items ?? []).map((item) => ({
    deptName: item.name,
    amountSum: item.total_amount ?? 0,
  }))
}

interface AttendanceMonthlyResponse {
  normal: number | null
  late: number | null
  absent: number | null
  total_records: number | null
  anomaly_count: number | null
  anomaly_rate: number | null
}

export async function fetchAttendanceMonthly(
  deptId: number | '',
  month: string,
): Promise<AttendanceMonthly> {
  const query = new URLSearchParams({ month })
  if (deptId !== '') query.set('dept_id', String(deptId))

  const result = await requestFull<ApiResponse<AttendanceMonthlyResponse>>(
    `/v1/reports/attendance-monthly?${query.toString()}`,
    { successCodes: SUCCESS_CODES },
  )
  const data = result.data

  return {
    normal: data.normal ?? 0,
    late: data.late ?? 0,
    absent: data.absent ?? 0,
    totalRecords: data.total_records ?? 0,
    recordCount: data.anomaly_count ?? 0,
    anomalyRate: Math.round((data.anomaly_rate ?? 0) * 1000) / 10,
  }
}

interface AttendanceAnomalyItem {
  id: number
  employee_no: string
  name?: string | null
  department_id: number
  department_name?: string | null
  date: string
  status: string
}

interface AttendanceAnomaliesResponse {
  month: string
  items: AttendanceAnomalyItem[]
  employee_count: number | null
  record_count: number | null
  total: number | null
  page: number | null
  page_size: number | null
}

export async function fetchAttendanceAnomalies(
  deptId: number | '',
  month: string,
  page = 1,
  pageSize = 10,
): Promise<AttendanceAnomaliesResult> {
  const query = new URLSearchParams({
    month,
    page: String(page),
    page_size: String(pageSize),
  })
  if (deptId !== '') query.set('dept_id', String(deptId))

  const result = await requestFull<ApiResponse<AttendanceAnomaliesResponse>>(
    `/v1/reports/attendance-anomalies?${query.toString()}`,
    { successCodes: SUCCESS_CODES },
  )
  const data = result.data

  return {
    records: (data.items ?? []).map((item) => ({
      recordId: item.id,
      empCode: item.employee_no,
      departmentName: item.department_name ?? '',
      deptId: item.department_id,
      recordDate: item.date,
      status: item.status,
    })),
    employeeCount: data.employee_count ?? 0,
    recordCount: data.record_count ?? 0,
    total: data.total ?? 0,
    page: data.page ?? page,
    pageSize: data.page_size ?? pageSize,
  }
}
