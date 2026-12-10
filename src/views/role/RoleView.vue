<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import RoleFormDialog from './components/RoleFormDialog.vue'
import RoleDetailDialog from './components/RoleDetailDialog.vue'
import { type Role, type RoleFormData } from './data'
import { createRole, deleteRole, fetchRoleDetail, fetchRoles, updateRole } from '@/api/role'
import { onRefresh } from '@/composables/useRefresh'
import { showErrorNotice, showSuccessNotice } from '@/composables/useErrorNotice'

const roles = ref<Role[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const pageSize = ref(10)
const page = ref(1)
const tableWrap = ref<HTMLElement | null>(null)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

async function loadRoles() {
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchRoles(page.value, pageSize.value)
    roles.value = result.items.map((item) => ({
      roleId: item.roleId,
      code: String(item.roleId),
      name: item.roleName,
      description: '',
      createdAt: '',
      headcount: item.headcount,
    }))
    total.value = result.total
  } catch (error) {
    roles.value = []
    total.value = 0
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

function goToPage(target: number) {
  if (target < 1 || target > totalPages.value || target === page.value) return
  page.value = target
  loadRoles()
}

function handlePageSizeChange() {
  page.value = 1
  loadRoles()
}

loadRoles()
onRefresh(loadRoles)

const formOpen = ref(false)
const editingRole = ref<Role | null>(null)
const detailOpen = ref(false)
const detailRole = ref<Role | null>(null)
const deleteTarget = ref<Role | null>(null)

const nextRoleCode = computed(() => '自动生成')

function openCreate() {
  editingRole.value = null
  formOpen.value = true
}

function openEdit(role: Role) {
  editingRole.value = role
  formOpen.value = true
}

async function openDetail(role: Role) {
  detailRole.value = role
  detailOpen.value = true
  if (role.roleId == null) return

  try {
    const detail = await fetchRoleDetail(role.roleId)
    if (!detailOpen.value) return
    detailRole.value = {
      ...role,
      code: String(detail.id),
      name: detail.name,
      headcount: detail.headcount,
      createdAt: detail.createTime ? detail.createTime.replace('T', ' ').slice(0, 16) : '—',
    }
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '详情加载失败')
  }
}

async function handleSubmit(data: RoleFormData) {
  try {
    if (editingRole.value) {
      if (editingRole.value.roleId == null) throw new Error('缺少角色编号')
      await updateRole(editingRole.value.roleId, data.name)
      await loadRoles()
    } else {
      await createRole(data.name)
      total.value += 1
      page.value = Math.ceil(total.value / pageSize.value)
      await loadRoles()
    }

    showSuccessNotice('操作成功')
    formOpen.value = false
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}

async function handleDelete() {
  if (!deleteTarget.value) return

  try {
    if (deleteTarget.value.roleId == null) throw new Error('缺少角色编号')
    await deleteRole(deleteTarget.value.roleId)
    deleteTarget.value = null

    await loadRoles()
    if (!roles.value.length && page.value > 1) {
      page.value -= 1
      await loadRoles()
    }
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}

watch(page, () => {
  if (tableWrap.value) tableWrap.value.scrollTop = 0
})
</script>

<template>
  <div class="role-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">ROLE MANAGEMENT</p>
        <h1 class="page-title">角色管理</h1>
        <p class="page-desc">定义岗位角色与职责边界，掌握角色下的在职人员规模。</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">
        <AppIcon name="plus" :size="15" />
        新增角色
      </button>
    </header>

    <div class="table-card">
      <div ref="tableWrap" class="table-wrap">
        <table class="role-table">
          <thead>
            <tr>
              <th>角色编号</th>
              <th>角色名称</th>
              <th>在职人数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in roles" :key="item.code">
              <td class="cell-code">{{ item.code }}</td>
              <td class="cell-name">{{ item.name }}</td>
              <td class="cell-count">{{ item.headcount }} 人</td>
              <td class="cell-actions">
                <button class="link-btn" type="button" @click="openDetail(item)">详情</button>
                <button class="link-btn" type="button" @click="openEdit(item)">编辑</button>
                <button class="link-btn link-btn--danger" type="button" @click="deleteTarget = item">删除</button>
              </td>
            </tr>
            <tr v-if="loading">
              <td colspan="4" class="empty-cell">正在加载角色数据...</td>
            </tr>
            <tr v-else-if="loadError">
              <td colspan="4" class="empty-cell">{{ loadError }}</td>
            </tr>
            <tr v-else-if="!roles.length">
              <td colspan="4" class="empty-cell">暂无角色数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer class="table-foot">
        <div class="table-foot__right">
          <p class="table-foot__total">共 {{ total }} 条</p>
          <label class="page-size">
            每页
            <span class="page-size__select">
              <select
                v-model.number="pageSize"
                aria-label="每页展示条数"
                @change="handlePageSizeChange"
              >
                <option :value="10">10</option>
                <option :value="20">20</option>
                <option :value="50">50</option>
              </select>
              <AppIcon name="chevron-down" :size="12" />
            </span>
            条
          </label>
          <div class="pager">
            <button
              class="pager__btn"
              type="button"
              :disabled="page === 1"
              aria-label="上一页"
              @click="goToPage(page - 1)"
            >
              ‹
            </button>
            <button
              v-for="item in totalPages"
              :key="item"
              class="pager__btn"
              :class="{ 'is-active': item === page }"
              type="button"
              @click="goToPage(item)"
            >
              {{ item }}
            </button>
            <button
              class="pager__btn"
              type="button"
              :disabled="page === totalPages"
              aria-label="下一页"
              @click="goToPage(page + 1)"
            >
              ›
            </button>
          </div>
        </div>
      </footer>
    </div>

    <RoleFormDialog
      :open="formOpen"
      :role="editingRole"
      :next-code="nextRoleCode"
      @close="formOpen = false"
      @submit="handleSubmit"
    />

    <RoleDetailDialog :open="detailOpen" :role="detailRole" @close="detailOpen = false" />

    <AppModal :open="!!deleteTarget" title="删除角色" width="400px" @close="deleteTarget = null">
      <p class="delete-text">确定删除「{{ deleteTarget?.name }}」吗？删除后该角色的配置将无法恢复。</p>
      <template #footer>
        <button type="button" class="btn-secondary" @click="deleteTarget = null">取消</button>
        <button type="button" class="btn-danger" @click="handleDelete">确认删除</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.role-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 2px 18px;
  flex-shrink: 0;
}

.eyebrow {
  margin-bottom: 10px;
  color: $green-500;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.2em;
}

.page-title {
  color: $text-900;
  font-family: $font-serif;
  font-size: 32px;
  font-weight: 600;
  letter-spacing: 2px;
  line-height: 1.2;
}

.page-desc {
  margin-top: 8px;
  color: $text-500;
  font-size: 12.5px;
}

.table-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 280px;
  border: 1px solid $border;
  border-radius: $radius-lg;
  background: $bg-card;
  box-shadow: $shadow-card;
  overflow: hidden;
}

.table-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.role-table {
  width: 100%;
  min-width: 640px;
  border-collapse: collapse;

  th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 12px 16px;
    border-bottom: 1px solid $border;
    background: #fafbf9;
    color: $text-400;
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-align: left;
    white-space: nowrap;

    &:first-child {
      width: 22%;
      padding-left: 22px;
    }

    &:nth-child(2) {
      width: 40%;
    }

    &:nth-child(3) {
      width: 20%;
    }

    &:last-child {
      width: 18%;
      padding-right: 22px;
      text-align: right;
    }
  }

  td {
    padding: 14px 16px;
    border-bottom: 1px solid #f2f5f1;
    color: $text-700;
    font-size: 12.5px;
    white-space: nowrap;

    &:first-child {
      padding-left: 22px;
    }

    &:last-child {
      padding-right: 22px;
    }
  }

  tbody tr {
    transition: background 0.15s ease;

    &:hover {
      background: #fafcf9;
    }

    &:last-child td {
      border-bottom: none;
    }
  }
}

.cell-code {
  color: $text-500;
  font-variant-numeric: tabular-nums;
}

.cell-name {
  color: $text-900;
  font-weight: 500;
}

.cell-count {
  color: $text-700;
  font-variant-numeric: tabular-nums;
}

.cell-actions {
  text-align: right;
}

.link-btn {
  color: #409eff;
  font-size: 12px;
  transition: color 0.2s ease;

  & + & {
    margin-left: 16px;
  }

  &:hover {
    color: #66b1ff;
  }

  &--danger {
    color: #f56c6c;

    &:hover {
      color: #f78989;
    }
  }
}

.empty-cell {
  padding: 56px 0 !important;
  color: $text-400;
  font-size: 12.5px;
  text-align: center;
}

.table-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  padding: 12px 20px;
  border-top: 1px solid $border;

  &__right {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  &__total {
    color: $text-400;
    font-size: 11.5px;
    white-space: nowrap;
  }
}

.page-size {
  display: flex;
  align-items: center;
  gap: 6px;
  color: $text-400;
  font-size: 11.5px;
  white-space: nowrap;

  &__select {
    position: relative;
    display: inline-flex;

    select {
      height: 28px;
      padding: 0 24px 0 9px;
      border: 1px solid $border-strong;
      border-radius: 7px;
      background: $bg-card;
      color: $text-700;
      font-size: 11.5px;
      appearance: none;
      cursor: pointer;

      &:focus {
        border-color: $green-400;
      }
    }

    svg {
      position: absolute;
      top: 50%;
      right: 7px;
      color: $text-400;
      pointer-events: none;
      transform: translateY(-50%);
    }
  }
}

.pager {
  display: flex;
  align-items: center;
  gap: 4px;

  &__btn {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 28px;
    height: 28px;
    padding: 0 6px;
    border-radius: 7px;
    color: $text-500;
    font-size: 11.5px;
    transition: all 0.2s ease;

    &:hover:not(:disabled) {
      background: $green-50;
      color: $green-700;
    }

    &.is-active {
      background: $green-900;
      color: #fff;
      font-weight: 500;
    }

    &:disabled {
      color: $text-300;
      cursor: not-allowed;
    }
  }
}

.delete-text {
  color: $text-500;
  font-size: 13px;
  line-height: 1.8;
}

@media (max-width: 720px) {
  .page-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
