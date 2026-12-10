<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElOption, ElSelect } from 'element-plus/es/components/select/index.mjs'
import 'element-plus/es/components/select/style/css'
import { ElConfigProvider } from 'element-plus/es/components/config-provider/index.mjs'
import { ElDatePicker } from 'element-plus/es/components/date-picker/index.mjs'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/es/components/date-picker/style/css'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import SalaryFormDialog from './components/SalaryFormDialog.vue'
import SalaryDetailDialog from './components/SalaryDetailDialog.vue'
import { formatMonth, type EmployeeOption, type SalaryFormData, type SalaryRecord } from './data'
import { createSalary, deleteSalary, fetchSalaries, updateSalary } from '@/api/salary'
import { fetchDepartments } from '@/api/department'
import { fetchEmployees } from '@/api/employee'
import { onRefresh } from '@/composables/useRefresh'
import { showErrorNotice, showSuccessNotice } from '@/composables/useErrorNotice'

const salaries = ref<SalaryRecord[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const pageSize = ref(10)
const page = ref(1)
const tableWrap = ref<HTMLElement | null>(null)
const employeeOptions = ref<EmployeeOption[]>([])
const departmentOptions = ref<{ value: number; label: string }[]>([])

const emptyFilters = { empCode: '', departmentId: '' as number | '', month: '' }
const filters = reactive({ ...emptyFilters, minAmount: '', maxAmount: '' })
const appliedFilters = ref({
  ...emptyFilters,
  minAmount: '' as number | '',
  maxAmount: '' as number | '',
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

async function loadEmployeeOptions() {
  try {
    const result = await fetchEmployees({ empStatus: 'Y', page: 1, pageSize: 100 })
    employeeOptions.value = result.items.map((item) => ({
      code: item.employeeNo,
      name: item.name,
      deptName: item.departmentName,
    }))
  } catch {
    employeeOptions.value = []
  }
}

async function loadDepartmentOptions() {
  try {
    const result = await fetchDepartments(1, 100)
    departmentOptions.value = result.items.map((item) => ({
      value: item.id,
      label: item.name,
    }))
  } catch {
    departmentOptions.value = []
  }
}

async function loadSalaries() {
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchSalaries({
      employeeCode: appliedFilters.value.empCode,
      departmentId: appliedFilters.value.departmentId,
      month: appliedFilters.value.month,
      minAmount: appliedFilters.value.minAmount,
      maxAmount: appliedFilters.value.maxAmount,
      page: page.value,
      pageSize: pageSize.value,
    })
    salaries.value = result.items
    total.value = result.total
  } catch (error) {
    salaries.value = []
    total.value = 0
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

function parseAmount(value: string): number | '' {
  const text = value.trim()
  if (!text) return ''

  const amount = Number(text)
  return Number.isFinite(amount) ? amount : ''
}

function applyFilters() {
  appliedFilters.value = {
    empCode: filters.empCode.trim(),
    departmentId: filters.departmentId,
    month: filters.month,
    minAmount: parseAmount(filters.minAmount),
    maxAmount: parseAmount(filters.maxAmount),
  }
  page.value = 1
  loadSalaries()
}

function resetFilters() {
  filters.empCode = ''
  filters.departmentId = ''
  filters.month = ''
  filters.minAmount = ''
  filters.maxAmount = ''
  applyFilters()
}

function goToPage(target: number) {
  if (target < 1 || target > totalPages.value || target === page.value) return
  page.value = target
  loadSalaries()
}

function handlePageSizeChange() {
  page.value = 1
  loadSalaries()
}

watch(page, () => {
  if (tableWrap.value) tableWrap.value.scrollTop = 0
})

loadEmployeeOptions()
loadDepartmentOptions()
loadSalaries()
onRefresh(loadSalaries)

const formOpen = ref(false)
const editingSalary = ref<SalaryRecord | null>(null)
const detailOpen = ref(false)
const detailSalary = ref<SalaryRecord | null>(null)
const deleteTarget = ref<SalaryRecord | null>(null)

function openCreate() {
  editingSalary.value = null
  formOpen.value = true
}

function openEdit(salary: SalaryRecord) {
  editingSalary.value = salary
  formOpen.value = true
}

function openDetail(salary: SalaryRecord) {
  detailSalary.value = salary
  detailOpen.value = true
}

async function handleSubmit(data: SalaryFormData) {
  try {
    if (editingSalary.value) {
      await updateSalary(editingSalary.value.employeeCode, editingSalary.value.month, data.amount)
      formOpen.value = false
      await loadSalaries()
    } else {
      await createSalary({
        employeeCode: data.employeeCode,
        month: data.month,
        amount: data.amount,
      })
      formOpen.value = false
      page.value = 1
      await loadSalaries()
    }
    showSuccessNotice('操作成功')
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}

async function handleDelete() {
  if (!deleteTarget.value) return

  try {
    await deleteSalary(deleteTarget.value.employeeCode, deleteTarget.value.month)
    deleteTarget.value = null

    await loadSalaries()
    if (!salaries.value.length && page.value > 1) {
      page.value -= 1
      await loadSalaries()
    }
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}
</script>

<template>
  <div class="salary-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">PAYROLL</p>
        <h1 class="page-title">薪资管理</h1>
        <p class="page-desc">按月记录员工薪资发放明细，支持录入、更正与追溯。</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">
        <AppIcon name="plus" :size="15" />
        新增薪资
      </button>
    </header>

    <section class="filter-bar">
      <div class="filter-bar__fields">
        <input
          v-model="filters.empCode"
          class="filter-input"
          type="text"
          placeholder="员工编号"
          aria-label="员工编号"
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
        <ElConfigProvider :locale="zhCn">
          <ElDatePicker
            v-model="filters.month"
            class="filter-month"
            type="month"
            value-format="YYYY-MM"
            placeholder="选择月份"
            :clearable="true"
          />
        </ElConfigProvider>
        <input
          v-model="filters.minAmount"
          class="filter-input filter-amount"
          type="number"
          min="0"
          placeholder="最低金额"
          aria-label="最低金额"
          @keyup.enter="applyFilters"
        />
        <input
          v-model="filters.maxAmount"
          class="filter-input filter-amount"
          type="number"
          min="0"
          placeholder="最高金额"
          aria-label="最高金额"
          @keyup.enter="applyFilters"
        />
      </div>
      <div class="filter-bar__actions">
        <button class="btn-primary filter-btn" type="button" @click="applyFilters">查询</button>
        <button class="btn-secondary filter-btn" type="button" @click="resetFilters">重置</button>
      </div>
    </section>

    <div class="table-card">
      <div ref="tableWrap" class="table-wrap">
        <table class="salary-table">
          <thead>
            <tr>
              <th>薪资编号</th>
              <th>员工编号</th>
              <th>员工姓名</th>
              <th>部门编号</th>
              <th>部门名称</th>
              <th>月份</th>
              <th>金额</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in salaries" :key="item.id">
              <td class="cell-code">{{ item.id }}</td>
              <td class="cell-muted">{{ item.employeeCode }}</td>
              <td class="cell-name">{{ item.employeeName }}</td>
              <td class="cell-muted">{{ item.departmentId }}</td>
              <td>{{ item.departmentName || '—' }}</td>
              <td class="cell-muted">{{ item.month }}</td>
              <td class="cell-amount">¥{{ item.amount.toLocaleString() }}</td>
              <td class="cell-actions">
                <button class="link-btn" type="button" @click="openDetail(item)">详情</button>
                <button class="link-btn" type="button" @click="openEdit(item)">编辑</button>
                <button class="link-btn link-btn--danger" type="button" @click="deleteTarget = item">删除</button>
              </td>
            </tr>
            <tr v-if="loadError">
              <td colspan="8" class="empty-cell">{{ loadError }}</td>
            </tr>
            <tr v-else-if="loading">
              <td colspan="8" class="empty-cell">加载中...</td>
            </tr>
            <tr v-else-if="!salaries.length">
              <td colspan="8" class="empty-cell">暂无薪资数据</td>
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

    <SalaryFormDialog
      :open="formOpen"
      :salary="editingSalary"
      :employees="employeeOptions"
      @close="formOpen = false"
      @submit="handleSubmit"
    />

    <SalaryDetailDialog :open="detailOpen" :salary="detailSalary" @close="detailOpen = false" />

    <AppModal :open="!!deleteTarget" title="删除薪资" width="400px" @close="deleteTarget = null">
      <p class="delete-text">
        确定删除「{{ deleteTarget?.employeeName }} · {{ deleteTarget ? formatMonth(deleteTarget.month) : '' }}」的薪资记录吗？删除后不可恢复。
      </p>
      <template #footer>
        <button type="button" class="btn-secondary" @click="deleteTarget = null">取消</button>
        <button type="button" class="btn-danger" @click="handleDelete">确认删除</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.salary-page {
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

.filter-amount {
  width: 110px;

  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    margin: 0;
    appearance: none;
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

.filter-month {
  width: 130px;
  height: 34px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px $border-strong inset;
  font-size: 12px;

  &.is-active {
    box-shadow: 0 0 0 1px $green-400 inset;
  }
}

.filter-btn {
  height: 34px;
  padding: 0 16px;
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

.salary-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;

  th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 12px 10px;
    border-bottom: 1px solid $border;
    background: #fafbf9;
    color: $text-400;
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-align: left;
    white-space: nowrap;

    &:first-child {
      padding-left: 22px;
    }

    &:nth-child(5) {
      width: 16%;
    }

    &:nth-child(7) {
      width: 12%;
    }

    &:last-child {
      padding-right: 22px;
      text-align: right;
    }
  }

  td {
    padding: 12px 10px;
    border-bottom: 1px solid #f2f5f1;
    color: $text-700;
    font-size: 12px;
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

.cell-muted {
  color: $text-500;
  font-variant-numeric: tabular-nums;
}

.cell-name {
  color: $text-900;
  font-weight: 500;
}

.cell-amount {
  color: $text-900;
  font-weight: 500;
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
    margin-left: 14px;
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
