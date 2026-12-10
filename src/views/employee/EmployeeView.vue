<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElOption, ElSelect } from 'element-plus/es/components/select/index.mjs'
import 'element-plus/es/components/select/style/css'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import StatusBadge from './components/StatusBadge.vue'
import EmployeeFormDialog from './components/EmployeeFormDialog.vue'
import EmployeeDetailDialog from './components/EmployeeDetailDialog.vue'
import { getAvatarTone, type Employee, type EmployeeFormData, type SelectOption } from './data'
import { createEmployee, deleteEmployee, fetchEmployees, updateEmployee } from '@/api/employee'
import { fetchDepartments } from '@/api/department'
import { fetchRoles } from '@/api/role'
import { onRefresh } from '@/composables/useRefresh'
import { showErrorNotice, showSuccessNotice } from '@/composables/useErrorNotice'

type TabKey = 'active' | 'archived'

const tabs: { key: TabKey; label: string }[] = [
  { key: 'active', label: '在职' },
  { key: 'archived', label: '离职' },
]

const employees = ref<Employee[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const pageSize = ref(10)
const page = ref(1)
const activeTab = ref<TabKey>('active')
const tableWrap = ref<HTMLElement | null>(null)

const departmentOptions = ref<SelectOption[]>([])
const roleOptions = ref<SelectOption[]>([])

const emptyFilters = { employeeNo: '', name: '', departmentId: '' as number | '' }
const filters = reactive({ ...emptyFilters })
const appliedFilters = ref({ ...emptyFilters })

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

async function loadOptions() {
  const [departments, roles] = await Promise.allSettled([
    fetchDepartments(1, 100),
    fetchRoles(1, 100),
  ])

  if (departments.status === 'fulfilled') {
    departmentOptions.value = departments.value.items.map((item) => ({
      value: item.id,
      label: item.name,
    }))
  }

  if (roles.status === 'fulfilled') {
    roleOptions.value = roles.value.items.map((item) => ({
      value: item.roleId,
      label: item.roleName,
    }))
  }
}

async function loadEmployees() {
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchEmployees({
      employeeNo: appliedFilters.value.employeeNo.trim(),
      name: appliedFilters.value.name.trim(),
      departmentId: appliedFilters.value.departmentId,
      empStatus: activeTab.value === 'archived' ? 'N' : 'Y',
      page: page.value,
      pageSize: pageSize.value,
    })

    employees.value = result.items
    total.value = result.total
  } catch (error) {
    employees.value = []
    total.value = 0
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  appliedFilters.value = { ...filters }
  page.value = 1
  loadEmployees()
}

function resetFilters() {
  Object.assign(filters, emptyFilters)
  applyFilters()
}

function goToPage(target: number) {
  if (target < 1 || target > totalPages.value || target === page.value) return
  page.value = target
  loadEmployees()
}

function handlePageSizeChange() {
  page.value = 1
  loadEmployees()
}

watch(activeTab, () => {
  page.value = 1
  loadEmployees()
})

watch(page, () => {
  if (tableWrap.value) tableWrap.value.scrollTop = 0
})

loadOptions()
loadEmployees()
onRefresh(loadEmployees)

const formOpen = ref(false)
const editingEmployee = ref<Employee | null>(null)
const detailOpen = ref(false)
const detailEmployee = ref<Employee | null>(null)
const deleteTarget = ref<Employee | null>(null)

function openCreate() {
  editingEmployee.value = null
  formOpen.value = true
}

function openEdit(employee: Employee) {
  editingEmployee.value = employee
  formOpen.value = true
}

function openDetail(employee: Employee) {
  detailEmployee.value = employee
  detailOpen.value = true
}

async function handleSubmit(data: EmployeeFormData) {
  if (data.departmentId === '' || data.roleId === '') return

  try {
    if (editingEmployee.value) {
      await updateEmployee(editingEmployee.value.id, {
        name: data.name,
        position: data.position,
        departmentId: data.departmentId,
        roleId: data.roleId,
        archived: data.archived,
      })
      formOpen.value = false
      await loadEmployees()
    } else {
      await createEmployee({
        employeeNo: data.employeeNo,
        name: data.name,
        position: data.position,
        departmentId: data.departmentId,
        roleId: data.roleId,
      })
      formOpen.value = false

      if (activeTab.value !== 'active') {
        page.value = 1
        activeTab.value = 'active'
      } else {
        page.value = 1
        await loadEmployees()
      }
    }
    showSuccessNotice('操作成功')
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}

async function handleDelete() {
  if (!deleteTarget.value) return

  try {
    await deleteEmployee(deleteTarget.value.id)
    deleteTarget.value = null

    await loadEmployees()
    if (!employees.value.length && page.value > 1) {
      page.value -= 1
      await loadEmployees()
    }
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}
</script>

<template>
  <div class="employee-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">EMPLOYEE DIRECTORY</p>
        <h1 class="page-title">员工管理</h1>
        <p class="page-desc">维护员工档案、组织归属与在职状态，支持档案详情追溯。</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">
        <AppIcon name="plus" :size="15" />
        新增员工
      </button>
    </header>

    <section class="filter-bar">
      <div class="filter-bar__fields">
        <input
          v-model="filters.employeeNo"
          class="filter-input"
          type="text"
          placeholder="员工编号"
          aria-label="员工编号"
          @keyup.enter="applyFilters"
        />
        <input
          v-model="filters.name"
          class="filter-input"
          type="text"
          placeholder="员工姓名"
          aria-label="员工姓名"
          @keyup.enter="applyFilters"
        />
        <ElSelect
          v-model="filters.departmentId"
          class="filter-dept"
          placeholder="部门名称"
          :clearable="true"
        >
          <ElOption
            v-for="dept in departmentOptions"
            :key="dept.value"
            :label="dept.label"
            :value="dept.value"
          />
        </ElSelect>
      </div>
      <div class="filter-bar__actions">
        <button class="btn-primary filter-btn" type="button" @click="applyFilters">查询</button>
        <button class="btn-secondary filter-btn" type="button" @click="resetFilters">重置</button>
      </div>
    </section>

    <div class="list-toolbar">
      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="tabs__item"
          :class="{ 'is-active': activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="table-card">
      <div ref="tableWrap" class="table-wrap">
        <table class="employee-table">
          <thead>
            <tr>
              <th>员工编号</th>
              <th>员工姓名</th>
              <th>部门编号</th>
              <th>部门名称</th>
              <th>角色编号</th>
              <th>角色名称</th>
              <th>岗位</th>
              <th>在职状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in employees" :key="item.id">
              <td class="cell-code">{{ item.employeeNo }}</td>
              <td>
                <div class="person">
                  <span class="person__avatar" :style="getAvatarTone(item.employeeNo)">{{ item.name.slice(0, 1) }}</span>
                  <p class="person__name">{{ item.name }}</p>
                </div>
              </td>
              <td class="cell-muted">{{ item.departmentId }}</td>
              <td>{{ item.departmentName || '—' }}</td>
              <td class="cell-muted">{{ item.roleId }}</td>
              <td>{{ item.roleName || '—' }}</td>
              <td>{{ item.position || '—' }}</td>
              <td><StatusBadge :archived="item.archived" /></td>
              <td class="cell-actions">
                <button class="link-btn" type="button" @click="openDetail(item)">详情</button>
                <button class="link-btn" type="button" @click="openEdit(item)">编辑</button>
                <button class="link-btn link-btn--danger" type="button" @click="deleteTarget = item">删除</button>
              </td>
            </tr>
            <tr v-if="loadError">
              <td colspan="9" class="empty-cell">{{ loadError }}</td>
            </tr>
            <tr v-else-if="loading">
              <td colspan="9" class="empty-cell">加载中...</td>
            </tr>
            <tr v-else-if="!employees.length">
              <td colspan="9" class="empty-cell">暂无员工数据</td>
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
              <select v-model.number="pageSize" aria-label="每页展示条数" @change="handlePageSizeChange">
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

    <EmployeeFormDialog
      :open="formOpen"
      :employee="editingEmployee"
      :department-options="departmentOptions"
      :role-options="roleOptions"
      @close="formOpen = false"
      @submit="handleSubmit"
    />

    <EmployeeDetailDialog :open="detailOpen" :employee="detailEmployee" @close="detailOpen = false" />

    <AppModal :open="!!deleteTarget" title="删除员工" width="400px" @close="deleteTarget = null">
      <p class="delete-text">
        确定删除「{{ deleteTarget?.name }}」吗？该员工将被归档并移至离职列表。
      </p>
      <template #footer>
        <button type="button" class="btn-secondary" @click="deleteTarget = null">取消</button>
        <button type="button" class="btn-danger" @click="handleDelete">确认删除</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.employee-page {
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
  padding: 10px 2px 22px;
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

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
  flex-shrink: 0;
  margin-bottom: 14px;
  padding: 12px 16px;
  border: 1px solid $border;
  border-radius: $radius-lg;
  background: $bg-card;
  box-shadow: $shadow-card;

  &__fields {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  &__actions {
    display: flex;
    gap: 8px;
  }
}

.filter-input {
  width: 126px;
  height: 34px;
  padding: 0 11px;
  border: 1px solid $border-strong;
  border-radius: 8px;
  background: $bg-card;
  color: $text-900;
  font-size: 12px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;

  &::placeholder {
    color: $text-300;
  }

  &:focus {
    border-color: $green-400;
    box-shadow: 0 0 0 3px rgba(58, 138, 109, 0.1);
  }
}

.filter-dept {
  width: 150px;

  :deep(.el-select__wrapper) {
    min-height: 34px;
    padding: 0 10px;
    border-radius: 8px;
    box-shadow: 0 0 0 1px $border-strong inset;
    font-size: 12px;

    &.is-focused {
      box-shadow: 0 0 0 1px $green-400 inset;
    }
  }
}

.filter-btn {
  height: 34px;
  padding: 0 16px;
  font-size: 12.5px;
}

.list-toolbar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-bottom: 14px;
}

.tabs {
  display: inline-flex;
  gap: 4px;

  &__item {
    height: 32px;
    padding: 0 16px;
    border-radius: 9px;
    color: $text-500;
    font-size: 12.5px;
    transition: all 0.2s ease;

    &:hover {
      color: $green-700;
    }

    &.is-active {
      background: $green-900;
      color: #fff;
      font-weight: 500;
    }
  }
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

.employee-table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;

  th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 11px 10px;
    border-bottom: 1px solid $border;
    background: #fafbf9;
    color: $text-400;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.05em;
    text-align: left;
    white-space: nowrap;

    &:first-child {
      padding-left: 20px;
    }

    &:last-child {
      padding-right: 20px;
      text-align: right;
    }
  }

  td {
    padding: 11px 10px;
    border-bottom: 1px solid #f2f5f1;
    color: $text-700;
    font-size: 12px;
    white-space: nowrap;

    &:first-child {
      padding-left: 20px;
    }

    &:last-child {
      padding-right: 20px;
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

.cell-muted {
  color: $text-500;
  font-variant-numeric: tabular-nums;
}

.cell-actions {
  text-align: right;
}

.person {
  display: flex;
  align-items: center;
  gap: 8px;

  &__avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    font-size: 11.5px;
    font-weight: 600;
    flex-shrink: 0;
  }

  &__name {
    color: $text-900;
    font-size: 12px;
    font-weight: 500;
  }
}

.link-btn {
  color: #409eff;
  font-size: 11.5px;
  transition: color 0.2s ease;

  & + & {
    margin-left: 12px;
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
  gap: 12px;
  flex-shrink: 0;
  padding: 12px 20px;
  border-top: 1px solid $border;

  &__total {
    color: $text-400;
    font-size: 11.5px;
    white-space: nowrap;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 16px;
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
