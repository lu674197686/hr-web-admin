export interface Department {
  id?: number
  code: string
  name: string
  createdAt: string
  headcount: number
}

export type DepartmentFormData = Pick<Department, 'name'>

const baseDepartments = [
  { code: '1', name: '研发部' },
  { code: '2', name: '运营部' },
]

export const initialDepartments: Department[] = baseDepartments.map((dept) => ({
  ...dept,
  createdAt: '',
  headcount: 0,
}))

export const monthOptions = (() => {
  const list: { value: string; label: string }[] = []
  const now = new Date()

  for (let index = 0; index < 12; index += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1)
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    list.push({ value, label: `${date.getFullYear()} 年 ${date.getMonth() + 1} 月` })
  }

  return list
})()
