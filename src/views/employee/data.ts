export interface Employee {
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

export interface EmployeeFormData {
  employeeNo: string
  name: string
  position: string
  departmentId: number | ''
  roleId: number | ''
  archived: boolean
}

export interface SelectOption {
  value: number
  label: string
}

export const statusMap = {
  active: { label: '在职', className: 'status--active' },
  archived: { label: '离职', className: 'status--resigned' },
}

const avatarTones = [
  { background: '#e2efe8', color: '#2f6b55' },
  { background: '#e3eaf3', color: '#436385' },
  { background: '#ece4f1', color: '#6a5088' },
  { background: '#f4e5e2', color: '#96564c' },
  { background: '#f4ecdc', color: '#8a6a33' },
  { background: '#ddeeee', color: '#2f6b68' },
]

export function getAvatarTone(code: string) {
  const index = Number(code.replace(/\D/g, '')) || 0
  return avatarTones[index % avatarTones.length]!
}
