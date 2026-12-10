import { requestFull, type ApiResponse } from './request'

export interface RoleListItem {
  roleId: number
  roleName: string
  headcount: number
}

export interface RoleListResult {
  items: RoleListItem[]
  total: number
  page: number
  pageSize: number
}

interface RoleListItemResponse {
  role_id: number
  role_name: string
  count_num: number | null
}

interface RoleListResponse
  extends ApiResponse<{
    items: RoleListItemResponse[]
    total: number | null
    page: number | null
    page_size: number | null
  }> {}

export async function fetchRoles(page = 1, pageSize = 20): Promise<RoleListResult> {
  const result = await requestFull<RoleListResponse>(
    `/v1/roles?page=${page}&page_size=${pageSize}`,
    { successCodes: [200] },
  )

  return {
    items: (result.data.items ?? []).map((item) => ({
      roleId: item.role_id,
      roleName: item.role_name,
      headcount: item.count_num ?? 0,
    })),
    total: result.data.total ?? 0,
    page: result.data.page ?? page,
    pageSize: result.data.page_size ?? pageSize,
  }
}

export interface RoleMutationResult {
  id: number
  name: string
}

export interface RoleDetail {
  id: number
  name: string
  headcount: number
  createTime: string
}

interface RoleMutationResponse extends ApiResponse<{ id: number; name: string }> {}

export async function createRole(name: string): Promise<RoleMutationResult> {
  const result = await requestFull<RoleMutationResponse>('/v1/roles', {
    method: 'POST',
    body: JSON.stringify({ name }),
    successCodes: [200],
  })

  return { id: result.data.id, name: result.data.name }
}

export async function updateRole(roleId: number, name: string): Promise<RoleMutationResult> {
  const result = await requestFull<RoleMutationResponse>(`/v1/roles/${roleId}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
    successCodes: [200],
  })

  return { id: result.data.id, name: result.data.name }
}

export async function deleteRole(roleId: number): Promise<boolean> {
  const result = await requestFull<ApiResponse<{ deleted: boolean }>>(`/v1/roles/${roleId}`, {
    method: 'DELETE',
    successCodes: [200],
  })

  return result.data.deleted ?? true
}

interface RoleDetailResponse
  extends ApiResponse<{
    id: number
    name: string
    count_num: number | null
    create_time: string | null
  }> {}

export async function fetchRoleDetail(roleId: number): Promise<RoleDetail> {
  const result = await requestFull<RoleDetailResponse>(`/v1/roles/${roleId}`, {
    successCodes: [200],
  })

  return {
    id: result.data.id,
    name: result.data.name,
    headcount: result.data.count_num ?? 0,
    createTime: result.data.create_time ?? '',
  }
}
