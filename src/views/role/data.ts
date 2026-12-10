export interface Role {
  roleId?: number
  code: string
  name: string
  description: string
  createdAt: string
  headcount: number
}

export type RoleFormData = Pick<Role, 'name' | 'description'>
