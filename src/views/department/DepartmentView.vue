<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  updateDepartment,
} from '@/api/department'
import { onRefresh } from '@/composables/useRefresh'
import { showErrorNotice, showSuccessNotice } from '@/composables/useErrorNotice'
import DepartmentFormDialog from './components/DepartmentFormDialog.vue'
import DepartmentDetailDialog from './components/DepartmentDetailDialog.vue'
import { type Department, type DepartmentFormData } from './data'

const departments = ref<Department[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const pageSize = ref(10)
const page = ref(1)
const tableWrap = ref<HTMLElement | null>(null)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

function formatDate(value: string) {
  return value ? value.replace('T', ' ').slice(0, 10) : '—'
}

async function loadDepartments() {
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchDepartments(page.value, pageSize.value)
    departments.value = result.items.map((item) => ({
      id: item.id,
      code: String(item.id),
      name: item.name,
      createdAt: formatDate(item.createTime),
      headcount: item.headcount,
    }))
    total.value = result.total
  } catch (error) {
    departments.value = []
    total.value = 0
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

function goToPage(target: number) {
  if (target < 1 || target > totalPages.value || target === page.value) return
  page.value = target
  loadDepartments()
}

function handlePageSizeChange() {
  page.value = 1
  loadDepartments()
}

loadDepartments()
onRefresh(loadDepartments)

const formOpen = ref(false)
const editingDepartment = ref<Department | null>(null)
const detailOpen = ref(false)
const detailDepartment = ref<Department | null>(null)
const deleteTarget = ref<Department | null>(null)

function openCreate() {
  editingDepartment.value = null
  formOpen.value = true
}

function openEdit(department: Department) {
  editingDepartment.value = department
  formOpen.value = true
}

function openDetail(department: Department) {
  detailDepartment.value = department
  detailOpen.value = true
}

async function handleSubmit(data: DepartmentFormData) {
  try {
    if (editingDepartment.value) {
      if (editingDepartment.value.id == null) throw new Error('缺少部门编号')
      await updateDepartment(editingDepartment.value.id, data.name)
      await loadDepartments()
    } else {
      await createDepartment(data.name)
      total.value += 1
      page.value = Math.ceil(total.value / pageSize.value)
      await loadDepartments()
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
    if (deleteTarget.value.id == null) throw new Error('缺少部门编号')
    await deleteDepartment(deleteTarget.value.id)
    deleteTarget.value = null

    await loadDepartments()
    if (!departments.value.length && page.value > 1) {
      page.value -= 1
      await loadDepartments()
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
  <div class="department-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">DEPARTMENT MANAGEMENT</p>
        <h1 class="page-title">部门管理</h1>
        <p class="page-desc">管理组织架构，查看人力成本与考勤异常。</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">
        <AppIcon name="plus" :size="15" />
        新增部门
      </button>
    </header>

    <div class="table-card">
      <div ref="tableWrap" class="table-wrap">
        <table class="department-table">
          <thead>
            <tr>
              <th>部门编号</th>
              <th>部门名称</th>
              <th>在职人数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in departments" :key="item.code">
              <td class="cell-code">{{ item.code }}</td>
              <td class="cell-name">{{ item.name }}</td>
              <td class="cell-count">{{ item.headcount }} 人</td>
              <td class="cell-actions">
                <button class="link-btn" type="button" @click="openDetail(item)">详情</button>
                <button class="link-btn" type="button" @click="openEdit(item)">编辑</button>
                <button class="link-btn link-btn--danger" type="button" @click="deleteTarget = item">删除</button>
              </td>
            </tr>
            <tr v-if="loadError">
              <td colspan="4" class="empty-cell">{{ loadError }}</td>
            </tr>
            <tr v-else-if="loading">
              <td colspan="4" class="empty-cell">加载中...</td>
            </tr>
            <tr v-else-if="!departments.length">
              <td colspan="4" class="empty-cell">暂无部门数据</td>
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
            <button class="pager__btn" type="button" :disabled="page === 1" aria-label="上一页" @click="goToPage(page - 1)">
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

    <DepartmentFormDialog
      :open="formOpen"
      :department="editingDepartment"
      @close="formOpen = false"
      @submit="handleSubmit"
    />

    <DepartmentDetailDialog :open="detailOpen" :department="detailDepartment" @close="detailOpen = false" />

    <AppModal :open="!!deleteTarget" title="删除部门" width="400px" @close="deleteTarget = null">
      <p class="delete-text">
        确定删除「{{ deleteTarget?.name }}」吗？删除后该部门的配置将无法恢复。
      </p>
      <template #footer>
        <button type="button" class="btn-secondary" @click="deleteTarget = null">取消</button>
        <button type="button" class="btn-danger" @click="handleDelete">确认删除</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.department-page {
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

.department-table {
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
