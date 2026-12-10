export interface SalaryRecord {
  id: number
  employeeId: number
  employeeCode: string
  employeeName: string
  departmentId: number
  departmentName: string
  month: string
  amount: number
}

export interface SalaryFormData {
  employeeCode: string
  month: string
  amount: number
}

export interface EmployeeOption {
  code: string
  name: string
  deptName: string
}

export function formatMonth(month: string) {
  const [year, value] = month.split('-')
  return `${year}年${Number(value)}月`
}
