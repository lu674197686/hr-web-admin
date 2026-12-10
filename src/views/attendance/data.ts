export interface AttendanceRecord {
  id: number
  employeeCode: string
  employeeName: string
  departmentId: number
  departmentName: string
  date: string
  status: string
}

export interface AttendanceFormData {
  employeeCode: string
  date: string
  status: string
}

export interface EmployeeOption {
  code: string
  name: string
  deptName: string
}

export const attendanceStatuses = ['正常', '迟到', '缺勤']

export const attendanceStatusClass: Record<string, string> = {
  正常: 'normal',
  迟到: 'late',
  早退: 'early',
  缺勤: 'absent',
  请假: 'leave',
}

export function statusClass(status: string) {
  return attendanceStatusClass[status] ?? 'normal'
}
