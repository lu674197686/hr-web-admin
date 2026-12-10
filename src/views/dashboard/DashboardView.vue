<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'
import { ElConfigProvider } from 'element-plus/es/components/config-provider/index.mjs'
import { ElDatePicker } from 'element-plus/es/components/date-picker/index.mjs'
import { ElOption, ElSelect } from 'element-plus/es/components/select/index.mjs'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/es/components/date-picker/style/css'
import 'element-plus/es/components/select/style/css'
import BaseChart from '@/components/BaseChart.vue'
import AppIcon from '@/components/AppIcon.vue'
import { onRefresh } from '@/composables/useRefresh'
import { initialDepartments } from '@/views/department/data'
import {
  fetchAttendanceAnomalies,
  fetchAttendanceMonthly,
  fetchDepartmentHeadcount,
  fetchDepartmentSalary,
  fetchReportOverview,
  type AttendanceAnomaliesResult,
  type AttendanceMonthly,
  type DepartmentHeadcount,
  type DepartmentSalary,
  type ReportOverview,
} from '@/api/report'

const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const selectedMonth = ref(currentMonth())

const overview = ref<ReportOverview | null>(null)
const departmentHeadcounts = ref<DepartmentHeadcount[]>([])
const departmentSalaries = ref<DepartmentSalary[]>([])
const loading = ref(false)
const loadError = ref('')

const kpis = computed(() => {
  const data = overview.value

  return [
    {
      label: '在职人数',
      value: data ? data.headcount.toLocaleString() : '—',
      unit: '人',
      icon: 'users',
      color: '#1f5c49',
      bg: '#e6f0ea',
    },
    {
      label: '部门数',
      value: data ? String(data.departmentCount) : '—',
      unit: '个',
      icon: 'building',
      color: '#3a8a6d',
      bg: '#eaf3ee',
    },
    {
      label: '当月薪资总额',
      value: data ? `¥${data.salaryTotal.toLocaleString()}` : '—',
      unit: '',
      icon: 'wallet',
      color: '#1f5c49',
      bg: '#e6f0ea',
    },
    {
      label: '异常人数',
      value: data ? String(data.anomalyEmployees) : '—',
      unit: '人',
      icon: 'clock',
      color: '#c98a2f',
      bg: '#fbf1de',
    },
  ]
})

async function loadDashboard(month: string) {
  loading.value = true
  loadError.value = ''

  try {
    const [overviewData, deptData, salaryData] = await Promise.all([
      fetchReportOverview(month),
      fetchDepartmentHeadcount(month),
      fetchDepartmentSalary(month),
    ])
    overview.value = overviewData
    departmentHeadcounts.value = deptData
    departmentSalaries.value = salaryData
  } catch (error) {
    overview.value = null
    departmentHeadcounts.value = []
    departmentSalaries.value = []
    loadError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    loading.value = false
  }
}

watch(selectedMonth, (month) => loadDashboard(month), { immediate: true })

const deptColors = ['#1f5c49', '#3d8b6d', '#5fa787', '#83bda1', '#aed3c0', '#d5e6dc']

const deptStats = computed(() =>
  departmentHeadcounts.value.map((item, index) => ({
    name: item.deptName,
    value: item.headcount,
    color: deptColors[index % deptColors.length] ?? '#1f5c49',
  })),
)

const totalHeadcount = computed(() => deptStats.value.reduce((sum, item) => sum + item.value, 0))

const tooltipStyle = {
  backgroundColor: '#ffffff',
  borderColor: '#e6ece7',
  borderWidth: 1,
  padding: [9, 12],
  textStyle: { color: '#33443c', fontSize: 12 },
  extraCssText: 'box-shadow: 0 12px 28px -8px rgba(21, 63, 52, 0.18); border-radius: 10px;',
}

// ===== 部门人数分布 =====
const headcountOption = computed<EChartsCoreOption>(() => ({
  color: deptStats.value.map((item) => item.color),
  tooltip: {
    trigger: 'item',
    ...tooltipStyle,
    formatter: '{b}<br/>{c} 人 · 占比 {d}%',
  },
  title: {
    text: String(totalHeadcount.value),
    subtext: '在职人数',
    left: 'center',
    top: '37%',
    itemGap: 4,
    textStyle: { fontSize: 30, fontWeight: 600, color: '#16241f' },
    subtextStyle: { fontSize: 11, color: '#93a19a' },
  },
  series: [
    {
      type: 'pie',
      radius: ['62%', '82%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderColor: '#ffffff', borderWidth: 3, borderRadius: 6 },
      label: { show: false },
      labelLine: { show: false },
      emphasis: { scale: true, scaleSize: 5 },
      data: deptStats.value.map((item) => ({ name: item.name, value: item.value })),
    },
  ],
}))

// ===== 部门人力成本对比 =====
const costData = computed(() =>
  departmentSalaries.value.map((item) => ({
    name: item.deptName,
    value: Number((item.amountSum / 10000).toFixed(1)),
  })),
)

const totalSalary = computed(() =>
  departmentSalaries.value.reduce((sum, item) => sum + item.amountSum, 0),
)

const costOption = computed<EChartsCoreOption>(() => ({
  grid: { top: 6, left: 74, right: 52, bottom: 0 },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    ...tooltipStyle,
    valueFormatter: (value: any) => `¥${Math.round(Number(value) * 10000).toLocaleString()}`,
  },
  xAxis: {
    type: 'value',
    axisLabel: { show: false },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { show: false },
  },
  yAxis: {
    type: 'category',
    inverse: true,
    data: costData.value.map((item) => item.name),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#6c7c74', fontSize: 12, margin: 14 },
  },
  series: [
    {
      type: 'bar',
      barWidth: 13,
      showBackground: true,
      backgroundStyle: { color: '#f2f6f2', borderRadius: 8 },
      itemStyle: {
        borderRadius: 8,
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: '#1f5c49' },
            { offset: 1, color: '#7bb99e' },
          ],
        },
      },
      label: {
        show: true,
        position: 'right',
        formatter: '{c} 万',
        color: '#33443c',
        fontSize: 12,
        fontWeight: 600,
      },
      data: costData.value.map((item) => item.value),
    },
  ],
}))

// ===== 考勤异常报表 =====
const selectedAnomalyDeptId = ref<number | ''>('')
const anomaliesPage = ref(1)
const anomaliesPageSize = ref(10)
const anomalies = ref<AttendanceAnomaliesResult>({
  records: [],
  employeeCount: 0,
  recordCount: 0,
  total: 0,
  page: 1,
  pageSize: 10,
})
const anomaliesLoading = ref(false)
const anomaliesError = ref('')

const anomalyTotalPages = computed(() =>
  Math.max(1, Math.ceil(anomalies.value.total / anomalies.value.pageSize)),
)

const anomalyTone = (status: string) => {
  if (status === '迟到') return 'late'
  if (status === '早退') return 'early'
  if (status === '缺卡' || status === '缺勤') return 'absent'
  return 'leave'
}

async function loadAnomalies() {
  anomaliesLoading.value = true
  anomaliesError.value = ''

  try {
    anomalies.value = await fetchAttendanceAnomalies(
      selectedAnomalyDeptId.value,
      selectedMonth.value,
      anomaliesPage.value,
      anomaliesPageSize.value,
    )
  } catch (error) {
    anomaliesError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    anomaliesLoading.value = false
  }
}

watch(
  [selectedAnomalyDeptId, selectedMonth],
  () => {
    anomaliesPage.value = 1
    loadAnomalies()
  },
  { immediate: true },
)

function changeAnomalyPage(page: number) {
  if (page < 1 || page > anomalyTotalPages.value || page === anomaliesPage.value) return
  anomaliesPage.value = page
  loadAnomalies()
}

function changeAnomalyPageSize() {
  anomaliesPage.value = 1
  loadAnomalies()
}

// ===== 考勤月度汇总 =====
const selectedDeptId = ref<number | ''>('')
const monthlyData = ref<AttendanceMonthly | null>(null)
const monthlyLoading = ref(false)
const monthlyError = ref('')

const fallbackDepartments = initialDepartments.map((item) => ({
  id: Number(item.code),
  name: item.name,
}))

const departmentOptions = computed(() =>
  departmentHeadcounts.value.length
    ? departmentHeadcounts.value.map((item, index) => ({ id: index + 1, name: item.deptName }))
    : fallbackDepartments,
)

const monthlyStats = computed<AttendanceMonthly>(
  () =>
    monthlyData.value ?? {
      normal: 0,
      late: 0,
      absent: 0,
      totalRecords: 0,
      recordCount: 0,
      anomalyRate: 0,
    },
)

const monthlyTotal = computed(
  () => monthlyStats.value.normal + monthlyStats.value.late + monthlyStats.value.absent,
)

const monthlyPercent = (value: number) =>
  monthlyTotal.value ? (value / monthlyTotal.value) * 100 : 0

async function loadMonthly(deptId: number | '', month: string) {
  monthlyLoading.value = true
  monthlyError.value = ''

  try {
    monthlyData.value = await fetchAttendanceMonthly(deptId, month)
  } catch (error) {
    monthlyData.value = null
    monthlyError.value = error instanceof Error ? error.message : '数据加载失败'
  } finally {
    monthlyLoading.value = false
  }
}

watch(
  [selectedMonth, selectedDeptId],
  ([month, deptId]) => loadMonthly(deptId, month),
  { immediate: true },
)

onRefresh(() => {
  loadDashboard(selectedMonth.value)
  loadMonthly(selectedDeptId.value, selectedMonth.value)
  loadAnomalies()
})
</script>

<template>
  <div class="dashboard">
    <header class="page-head">
      <div class="page-head__text">
        <p class="eyebrow">REPORTS &amp; ANALYTICS</p>
        <h1 class="page-title">报表看板</h1>
        <p class="page-desc">汇总在职人力、部门分布与考勤数据，实时掌握组织运行状况。</p>
      </div>

      <div class="page-head__actions">
        <ElConfigProvider :locale="zhCn">
          <ElDatePicker
            v-model="selectedMonth"
            class="month-picker"
            type="month"
            format="YYYY 年 MM 月"
            value-format="YYYY-MM"
            placeholder="选择月份"
            :clearable="false"
            :editable="false"
          />
        </ElConfigProvider>
      </div>
    </header>

    <p v-if="loadError" class="load-error">概览数据加载失败：{{ loadError }}</p>

    <section class="kpi-grid" :class="{ 'is-loading': loading }">
      <article v-for="item in kpis" :key="item.label" class="kpi-card">
        <div class="kpi-card__head">
          <span class="kpi-card__label">{{ item.label }}</span>
          <span class="kpi-card__icon" :style="{ color: item.color, background: item.bg }">
            <AppIcon :name="item.icon" :size="17" />
          </span>
        </div>
        <p class="kpi-card__value">
          {{ item.value }}<span v-if="item.unit" class="kpi-card__unit">{{ item.unit }}</span>
        </p>
      </article>
    </section>

    <section class="chart-grid">
      <article class="panel panel--headcount">
        <header class="panel__head">
          <div>
            <h2 class="panel__title">部门人数分布</h2>
            <p class="panel__sub">在职员工按部门统计</p>
          </div>
        </header>

        <div class="headcount">
          <BaseChart :option="headcountOption" height="232px" class="headcount__chart" />
          <ul class="dept-legend">
            <li v-for="dept in deptStats" :key="dept.name">
              <span class="dept-legend__dot" :style="{ background: dept.color }"></span>
              <span class="dept-legend__name">{{ dept.name }}</span>
              <span class="dept-legend__count">{{ dept.value }}</span>
              <span class="dept-legend__percent">{{ totalHeadcount ? Math.round((dept.value / totalHeadcount) * 100) : 0 }}%</span>
            </li>
          </ul>
        </div>
      </article>

      <article class="panel panel--cost">
        <header class="panel__head">
          <div>
            <h2 class="panel__title">部门人力成本对比</h2>
            <p class="panel__sub">当月各部门薪资支出（万元）</p>
          </div>
          <span class="panel__meta">合计 ¥{{ totalSalary.toLocaleString() }}</span>
        </header>
        <BaseChart :option="costOption" height="232px" />
      </article>

      <article class="panel panel--monthly">
        <header class="panel__head">
          <div>
            <h2 class="panel__title">考勤月度汇总</h2>
          </div>
          <ElSelect
            v-model="selectedDeptId"
            class="dept-select"
            size="small"
            placeholder="选择部门"
            :clearable="true"
          >
            <ElOption
              v-for="dept in departmentOptions"
              :key="dept.id"
              :label="dept.name"
              :value="dept.id"
            />
          </ElSelect>
        </header>

        <div class="monthly" :class="{ 'is-loading': monthlyLoading }">
          <template v-if="!monthlyError">
            <div class="monthly__stats">
              <div class="monthly__stat">
                <span class="monthly__label">正常出勤</span>
                <strong class="monthly__value">{{ monthlyStats.normal }}<em>次</em></strong>
              </div>
              <div class="monthly__stat monthly__stat--late">
                <span class="monthly__label">迟到</span>
                <strong class="monthly__value">{{ monthlyStats.late }}<em>次</em></strong>
              </div>
              <div class="monthly__stat monthly__stat--absent">
                <span class="monthly__label">缺勤</span>
                <strong class="monthly__value">{{ monthlyStats.absent }}<em>次</em></strong>
              </div>
              <div class="monthly__stat monthly__stat--rate">
                <span class="monthly__label">异常率</span>
                <strong class="monthly__value">{{ monthlyStats.anomalyRate }}<em>%</em></strong>
              </div>
            </div>

            <div class="monthly__composition">
              <div class="monthly__track">
                <span
                  class="monthly__seg monthly__seg--normal"
                  :style="{ width: `${monthlyPercent(monthlyStats.normal)}%` }"
                ></span>
                <span
                  class="monthly__seg monthly__seg--late"
                  :style="{ width: `${monthlyPercent(monthlyStats.late)}%` }"
                ></span>
                <span
                  class="monthly__seg monthly__seg--absent"
                  :style="{ width: `${monthlyPercent(monthlyStats.absent)}%` }"
                ></span>
              </div>
              <div class="monthly__legend">
                <span><i class="monthly__dot monthly__dot--normal"></i>正常 {{ monthlyStats.normal }}</span>
                <span><i class="monthly__dot monthly__dot--late"></i>迟到 {{ monthlyStats.late }}</span>
                <span><i class="monthly__dot monthly__dot--absent"></i>缺勤 {{ monthlyStats.absent }}</span>
              </div>
            </div>

            <div class="monthly__foot">
              <span>总记录 <b>{{ monthlyStats.totalRecords }}</b> 条</span>
              <span>异常记录 <b>{{ monthlyStats.recordCount }}</b> 条</span>
            </div>
          </template>

          <p v-else class="monthly__empty">数据加载失败：{{ monthlyError }}</p>
        </div>
      </article>

      <article class="panel panel--exception">
        <header class="panel__head">
          <div>
            <h2 class="panel__title">考勤异常报表</h2>
          </div>
          <ElSelect
            v-model="selectedAnomalyDeptId"
            class="dept-select"
            size="small"
            placeholder="选择部门"
            :clearable="true"
          >
            <ElOption
              v-for="dept in departmentOptions"
              :key="dept.id"
              :label="dept.name"
              :value="dept.id"
            />
          </ElSelect>
        </header>

        <div class="anomalies" :class="{ 'is-loading': anomaliesLoading }">
          <template v-if="!anomaliesError">
            <div class="anomalies__table">
              <div class="anomalies__head">
                <span>员工编号</span>
                <span>部门名称</span>
                <span>异常日期</span>
                <span>异常类型</span>
              </div>

              <ul v-if="anomalies.records.length" class="anomalies__body">
                <li v-for="record in anomalies.records" :key="record.recordId">
                  <span class="anomalies__code">{{ record.empCode }}</span>
                  <span class="anomalies__dept">{{ record.departmentName || '—' }}</span>
                  <span class="anomalies__date">{{ record.recordDate }}</span>
                  <span class="anomalies__badge" :class="`is-${anomalyTone(record.status)}`">
                    {{ record.status }}
                  </span>
                </li>
              </ul>
              <p v-else class="anomalies__empty">本月暂无考勤异常记录</p>
            </div>

            <div class="anomalies__foot">
              <div class="anomalies__summary">
                <span>异常人数 <b>{{ anomalies.employeeCount }}</b> 人</span>
                <span>异常记录 <b>{{ anomalies.total }}</b> 条</span>
              </div>
              <div class="anomalies__foot-right">
                <span>共 {{ anomalies.total }} 条</span>
                <label class="anomalies__size">
                  每页
                  <span class="anomalies__size-select">
                    <select v-model.number="anomaliesPageSize" @change="changeAnomalyPageSize">
                      <option :value="10">10</option>
                      <option :value="20">20</option>
                      <option :value="50">50</option>
                    </select>
                    <AppIcon name="chevron-down" :size="12" />
                  </span>
                  条
                </label>
                <div class="anomalies__pager">
                  <button
                    type="button"
                    :disabled="anomalies.page <= 1"
                    aria-label="上一页"
                    @click="changeAnomalyPage(anomalies.page - 1)"
                  >
                    ‹
                  </button>
                  <button
                    v-for="item in anomalyTotalPages"
                    :key="item"
                    type="button"
                    class="anomalies__page"
                    :class="{ 'is-active': item === anomalies.page }"
                    @click="changeAnomalyPage(item)"
                  >
                    {{ item }}
                  </button>
                  <button
                    type="button"
                    :disabled="anomalies.page >= anomalyTotalPages"
                    aria-label="下一页"
                    @click="changeAnomalyPage(anomalies.page + 1)"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
          </template>

          <p v-else class="anomalies__empty">数据加载失败：{{ anomaliesError }}</p>
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped lang="scss">
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 2px 22px;

  &__text {
    min-width: 0;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 4px;
  }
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

.month-picker {
  width: 160px;
  height: 36px;

  :deep(.el-input__wrapper) {
    height: 36px;
    padding: 0 12px;
    border-radius: 10px;
    background: $bg-card;
    box-shadow: 0 0 0 1px $border inset;
    transition: box-shadow 0.2s ease;

    &:hover {
      box-shadow: 0 0 0 1px $border-strong inset;
    }

    &.is-focus {
      box-shadow:
        0 0 0 1px $green-400 inset,
        0 0 0 3px rgba(58, 138, 109, 0.1);
    }
  }

  :deep(.el-input__prefix) {
    margin-right: 6px;
    color: $text-500;
  }

  :deep(.el-input__inner) {
    color: $text-700;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
}

// ===== KPI 卡片 =====
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
  transition: opacity 0.2s ease;

  &.is-loading {
    opacity: 0.55;
  }
}

.load-error {
  margin-bottom: 12px;
  color: $red-500;
  font-size: 12px;
}

.kpi-card {
  padding: 18px 20px 16px;
  border: 1px solid $border;
  border-radius: $radius-lg;
  background: $bg-card;
  box-shadow: $shadow-card;
  transition:
    transform 0.24s ease,
    box-shadow 0.24s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: $shadow-hover;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__label {
    color: $text-500;
    font-size: 12px;
    letter-spacing: 0.3px;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
  }

  &__value {
    margin: 14px 0 2px;
    color: $text-900;
    font-size: 27px;
    font-weight: 600;
    letter-spacing: -0.2px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__unit {
    margin-left: 4px;
    color: $text-500;
    font-size: 12px;
    font-weight: 400;
  }
}

// ===== 图表区 =====
.chart-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 18px;
}

.panel {
  display: flex;
  flex-direction: column;
  padding: 20px 22px 14px;
  border: 1px solid $border;
  border-radius: $radius-lg;
  background: $bg-card;
  box-shadow: $shadow-card;

  &--headcount {
    grid-column: span 5;
  }

  &--cost {
    grid-column: span 7;
  }

  &--exception {
    grid-column: span 7;
  }

  &--monthly {
    grid-column: span 5;
  }

  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 6px;
  }

  &__title {
    color: $text-900;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.2px;
  }

  &__sub {
    margin-top: 4px;
    color: $text-400;
    font-size: 11.5px;
  }

  &__meta {
    flex-shrink: 0;
    padding: 4px 10px;
    border-radius: 999px;
    background: $green-50;
    color: $green-700;
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
}

.dept-select {
  width: 132px;
  flex-shrink: 0;

  :deep(.el-select__wrapper) {
    min-height: 30px;
    padding: 0 10px;
    border-radius: $radius-sm;
    box-shadow: 0 0 0 1px $border inset;
    font-size: 11.5px;

    &.is-focused {
      box-shadow: 0 0 0 1px $green-400 inset;
    }
  }
}

.monthly {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  padding-top: 10px;
  transition: opacity 0.2s ease;

  &.is-loading {
    opacity: 0.55;
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  &__stat {
    padding: 9px 12px;
    border-radius: $radius-md;
    background: $bg-soft;

    &--late .monthly__value {
      color: $amber-600;
    }

    &--absent .monthly__value {
      color: $red-500;
    }

    &--rate {
      background: $green-50;

      .monthly__value {
        color: $green-800;
      }
    }
  }

  &__label {
    display: block;
    color: $text-400;
    font-size: 11px;
  }

  &__value {
    display: block;
    margin-top: 3px;
    color: $text-900;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;

    em {
      margin-left: 2px;
      color: $text-400;
      font-size: 11px;
      font-style: normal;
      font-weight: 400;
    }
  }

  &__track {
    display: flex;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: #eef2ee;
  }

  &__seg {
    height: 100%;
    transition: width 0.35s ease;

    &--normal {
      background: $green-500;
    }

    &--late {
      background: $amber-500;
    }

    &--absent {
      background: $red-500;
    }
  }

  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 10px;

    span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: $text-500;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
    }
  }

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;

    &--normal {
      background: $green-500;
    }

    &--late {
      background: $amber-500;
    }

    &--absent {
      background: $red-500;
    }
  }

  &__foot {
    display: flex;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px dashed $border-strong;
    color: $text-400;
    font-size: 11.5px;

    b {
      color: $text-700;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
  }

  &__empty {
    margin: auto;
    color: $text-400;
    font-size: 12px;
  }
}

.anomalies {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
  transition: opacity 0.2s ease;

  &.is-loading {
    opacity: 0.55;
  }

  &__summary {
    display: flex;
    gap: 18px;
    color: $text-400;
    font-size: 11.5px;

    b {
      color: $text-900;
      font-size: 14px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
  }

  &__head,
  &__body li {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr) 88px 76px;
    align-items: center;
    gap: 10px;
  }

  &__table {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 150px;
    max-height: 232px;
    overflow: hidden;
    border: 1px solid $border-strong;
    border-radius: $radius-md;
    background: $bg-card;
  }

  &__head {
    padding: 8px 12px;
    border-bottom: 1px solid $border;
    background: $bg-soft;
    color: $text-400;
    font-size: 10.5px;
    letter-spacing: 0.04em;
  }

  &__body {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;

    li {
      padding: 9px 12px;
      font-size: 11.5px;

      & + li {
        border-top: 1px solid $border;
      }
    }
  }

  &__code {
    color: $text-700;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
  }

  &__date {
    color: $text-500;
    font-variant-numeric: tabular-nums;
  }

  &__dept {
    overflow: hidden;
    color: $text-700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__badge {
    justify-self: start;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 500;

    &.is-late {
      background: $amber-100;
      color: $amber-600;
    }

    &.is-early {
      background: $green-100;
      color: $green-600;
    }

    &.is-absent {
      background: $red-100;
      color: $red-500;
    }

    &.is-leave {
      background: #eef2ee;
      color: $text-500;
    }
  }

  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-top: 4px;
    color: $text-400;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__foot-right {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  &__size {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  &__size-select {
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
        outline: none;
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

  &__pager {
    display: flex;
    align-items: center;
    gap: 4px;

    button {
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      height: 28px;
      padding: 0 6px;
      border-radius: 7px;
      background: transparent;
      color: $text-500;
      font-size: 12px;
      cursor: pointer;
      transition:
        background-color 0.15s ease,
        color 0.15s ease;

      &:hover:not(:disabled):not(.is-active) {
        background: $green-50;
        color: $green-700;
      }

      &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      &.is-active {
        background: $green-900;
        color: #ffffff;
        font-size: 11.5px;
        font-weight: 600;
      }
    }
  }

  &__empty {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    color: $text-400;
    font-size: 12px;
  }
}

.headcount {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;

  &__chart {
    flex: 1;
    min-width: 0;
  }
}

.dept-legend {
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 152px;
  padding-right: 4px;

  li {
    display: grid;
    grid-template-columns: 8px 1fr auto auto;
    align-items: center;
    gap: 7px;
    font-size: 11.5px;
  }

  &__dot {
    width: 7px;
    height: 7px;
    border-radius: 2px;
  }

  &__name {
    overflow: hidden;
    color: $text-500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__count {
    color: $text-900;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  &__percent {
    min-width: 26px;
    color: $text-400;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
}

@media (max-width: 1360px) {
  .panel--headcount,
  .panel--cost,
  .panel--exception,
  .panel--monthly {
    grid-column: span 6;
  }
}

@media (max-width: 1080px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1120px) {
  .panel--headcount,
  .panel--cost,
  .panel--exception,
  .panel--monthly {
    grid-column: span 12;
  }
}

@media (max-width: 720px) {
  .page-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .headcount {
    flex-direction: column;
  }

  .dept-legend {
    width: 100%;
    padding-bottom: 8px;
  }
}
</style>
