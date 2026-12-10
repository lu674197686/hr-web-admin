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
import AttendanceFormDialog from './components/AttendanceFormDialog.vue'
import AttendanceDetailDialog from './components/AttendanceDetailDialog.vue'
import {
  attendanceStatuses,
  statusClass,
  type AttendanceFormData,
  type AttendanceRecord,
  type EmployeeOption,
} from './data'
import {
  createAttendance,
  deleteAttendance,
  fetchAttendances,
  updateAttendance,
} from '@/api/attendance'
import { fetchDepartments } from '@/api/department'
import { fetchEmployees } from '@/api/employee'
import { onRefresh } from '@/composables/useRefresh'
import { showErrorNotice, showSuccessNotice } from '@/composables/useErrorNotice'

const attendances = ref<AttendanceRecord[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const activeStatus = ref('all')
const pageSize = ref(10)
const page = ref(1)
const tableWrap = ref<HTMLElement | null>(null)
const employeeOptions = ref<EmployeeOption[]>([])
const departmentOptions = ref<{ value: number; label: string }[]>([])

const emptyFilters = { empCode: '', departmentId: '' as number | '' }
const filters = reactive({ ...emptyFilters, dateRange: [] as string[] | null })
const appliedFilters = ref({ ...emptyFilters, dateFrom: '', dateTo: '' })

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

async function loadAttendances() {
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchAttendances({
      employeeCode: appliedFilters.value.empCode,
      departmentId: appliedFilters.value.departmentId,
      dateFrom: appliedFilters.value.dateFrom,
      dateTo: appliedFilters.value.dateTo,
      status: activeStatus.value === 'all' ? '' : activeStatus.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    attendances.value = result.items
    total.value = result.total
  } catch (error) {
    attendances.value = []
    total.value = 0
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  appliedFilters.value = {
    empCode: filters.empCode.trim(),
    departmentId: filters.departmentId,
    dateFrom: filters.dateRange?.[0] ?? '',
    dateTo: filters.dateRange?.[1] ?? '',
  }
  page.value = 1
  loadAttendances()
}

function resetFilters() {
  filters.empCode = ''
  filters.departmentId = ''
  filters.dateRange = []
  applyFilters()
}

function goToPage(target: number) {
  if (target < 1 || target > totalPages.value || target === page.value) return
  page.value = target
  loadAttendances()
}

function handlePageSizeChange() {
  page.value = 1
  loadAttendances()
}

watch(activeStatus, () => {
  page.value = 1
  loadAttendances()
})

watch(page, () => {
  if (tableWrap.value) tableWrap.value.scrollTop = 0
})

loadEmployeeOptions()
loadDepartmentOptions()
loadAttendances()
onRefresh(loadAttendances)

const formOpen = ref(false)
const editingAttendance = ref<AttendanceRecord | null>(null)
const detailOpen = ref(false)
const detailAttendance = ref<AttendanceRecord | null>(null)
const deleteTarget = ref<AttendanceRecord | null>(null)

function openCreate() {
  editingAttendance.value = null
  formOpen.value = true
}

function openEdit(attendance: AttendanceRecord) {
  editingAttendance.value = attendance
  formOpen.value = true
}

function openDetail(attendance: AttendanceRecord) {
  detailAttendance.value = attendance
  detailOpen.value = true
}

async function handleSubmit(data: AttendanceFormData) {
  try {
    if (editingAttendance.value) {
      await updateAttendance(editingAttendance.value.id, data.status)
      formOpen.value = false
      await loadAttendances()
    } else {
      await createAttendance({
        employeeCode: data.employeeCode,
        date: data.date,
        status: data.status,
      })
      formOpen.value = false

      if (activeStatus.value !== 'all') {
        page.value = 1
        activeStatus.value = 'all'
      } else {
        page.value = 1
        await loadAttendances()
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
    await deleteAttendance(deleteTarget.value.id)
    deleteTarget.value = null

    await loadAttendances()
    if (!attendances.value.length && page.value > 1) {
      page.value -= 1
      await loadAttendances()
    }
  } catch (error) {
    showErrorNotice(error instanceof Error ? error.message : '操作失败')
  }
}
</script>

<template>
  <div class="attendance-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">ATTENDANCE</p>
        <h1 class="page-title">考勤管理</h1>
        <p class="page-desc">登记每日考勤状态，及时跟进迟到、早退与缺勤情况。</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">
        <AppIcon name="plus" :size="15" />
        新增考勤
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
            v-model="filters.dateRange"
            class="filter-date"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :clearable="true"
          />
        </ElConfigProvider>
      </div>
      <div class="filter-bar__actions">
        <button class="btn-primary filter-btn" type="button" @click="applyFilters">查询</button>
        <button class="btn-secondary filter-btn" type="button" @click="resetFilters">重置</button>
      </div>
    </section>

    <div class="list-toolbar">
      <div class="tabs">
        <button
          class="tabs__item"
          :class="{ 'is-active': activeStatus === 'all' }"
          type="button"
          @click="activeStatus = 'all'"
        >
          全部
        </button>
        <button
          v-for="status in attendanceStatuses"
          :key="status"
          class="tabs__item"
          :class="{ 'is-active': activeStatus === status }"
          type="button"
          @click="activeStatus = status"
        >
          {{ status }}
        </button>
      </div>
    </div>

    <div class="table-card">
      <div ref="tableWrap" class="table-wrap">
        <table class="attendance-table">
          <thead>
            <tr>
              <th>考勤编号</th>
              <th>员工编号</th>
              <th>员工姓名</th>
              <th>部门编号</th>
              <th>部门名称</th>
              <th>日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in attendances" :key="item.id">
              <td class="cell-code">{{ item.id }}</td>
              <td class="cell-muted">{{ item.employeeCode }}</td>
              <td class="cell-name">{{ item.employeeName }}</td>
              <td class="cell-muted">{{ item.departmentId }}</td>
              <td>{{ item.departmentName || '—' }}</td>
              <td class="cell-muted">{{ item.date }}</td>
              <td>
                <span class="status" :class="`status--${statusClass(item.status)}`">
                  {{ item.status }}
                </span>
              </td>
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
            <tr v-else-if="!attendances.length">
              <td colspan="8" class="empty-cell">暂无考勤数据</td>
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

    <AttendanceFormDialog
      :open="formOpen"
      :attendance="editingAttendance"
      :employees="employeeOptions"
      @close="formOpen = false"
      @submit="handleSubmit"
    />

    <AttendanceDetailDialog
      :open="detailOpen"
      :attendance="detailAttendance"
      @close="detailOpen = false"
    />

    <AppModal :open="!!deleteTarget" title="删除考勤" width="400px" @close="deleteTarget = null">
      <p class="delete-text">
        确定删除「{{ deleteTarget?.employeeName }} · {{ deleteTarget?.date }}」的考勤记录吗？删除后不可恢复。
      </p>
      <template #footer>
        <button type="button" class="btn-secondary" @click="deleteTarget = null">取消</button>
        <button type="button" class="btn-danger" @click="handleDelete">确认删除</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.attendance-page {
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

.filter-date {
  width: 250px;
  height: 34px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px $border-strong inset;
  font-size: 12px;

  &.is-active {
    box-shadow: 0 0 0 1px $green-400 inset;
  }

  :deep(.el-range-input) {
    font-size: 12px;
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
  padding-bottom: 14px;
}

.tabs {
  display: flex;
  align-items: center;
  gap: 4px;

  &__item {
    padding: 6px 14px;
    border-radius: 8px;
    color: $text-500;
    font-size: 11.5px;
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

.attendance-table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;

  th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 12px 8px;
    border-bottom: 1px solid $border;
    background: #fafbf9;
    color: $text-400;
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-align: left;
    white-space: nowrap;

    &:first-child {
      padding-left: 18px;
    }

    &:nth-child(5) {
      width: 15%;
    }

    &:nth-child(7) {
      width: 11%;
    }

    &:last-child {
      padding-right: 18px;
      text-align: right;
    }
  }

  td {
    padding: 11px 8px;
    border-bottom: 1px solid #f2f5f1;
    color: $text-700;
    font-size: 12px;
    white-space: nowrap;

    &:first-child {
      padding-left: 18px;
    }

    &:last-child {
      padding-right: 18px;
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

.cell-actions {
  text-align: right;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;

  &::before {
    content: '';
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }

  &--normal {
    background: #e9f6ee;
    color: #2f7d5f;
  }

  &--late {
    background: #fdf1dc;
    color: #b5781c;
  }

  &--early {
    background: #f8f1d8;
    color: #9a8524;
  }

  &--absent {
    background: #fcebe8;
    color: #c14b3c;
  }

  &--leave {
    background: #e9f0fb;
    color: #4a6b9d;
  }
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
