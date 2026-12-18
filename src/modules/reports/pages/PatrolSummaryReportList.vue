<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Toolbar from 'primevue/toolbar'
import { useI18n } from 'vue-i18n'

import BaseButtonGroup from '@/components/common/buttons/BaseButtonGroup.vue'
import BaseIconButton from '@/components/common/buttons/BaseIconButton.vue'
import PatrolSummaryReportFilters from '@/modules/reports/components/PatrolSummaryReportFilters.vue'
import PatrolSummaryTable from '@/modules/reports/components/PatrolSummaryTable.vue'
import PatrolSummaryChartCard from '@/modules/reports/components/PatrolSummaryChartCard.vue'
import PatrolSummaryMissedPatrolDialog from '@/modules/reports/components/PatrolSummaryMissedPatrolDialog.vue'
import PatrolSummaryTimeProblemDialog from '@/modules/reports/components/PatrolSummaryTimeProblemDialog.vue'
import PatrolSummaryInsufficientPatrolDialog from '@/modules/reports/components/PatrolSummaryInsufficientPatrolDialog.vue'
import PatrolSummaryShiftProblemDialog from '@/modules/reports/components/PatrolSummaryShiftProblemDialog.vue'
import { usePatrolSummaryReportsStore } from '@/modules/reports/patrolSummaryReports.store'
import { useHolidayPatrolSummaryReportsStore } from '@/modules/reports/holidayPatrolSummaryReports.store'
import { parseReportMailDateRange } from '@/modules/reports/reportMailLink'
import type {
  PatrolSummaryInsufficientPatrolDetailRow,
  PatrolSummaryMissedPatrolDetailRow,
  PatrolSummaryReportRow,
  PatrolSummaryShiftProblemDetailRow,
  PatrolSummaryTimeProblemDetailRow,
} from '@/modules/reports/reports.types'

type PatrolSummaryChartExpose = {
  getBase64Image: () => string
}

const toast = useToast()
const router = useRouter()
const route = useRoute()

const props = withDefaults(
  defineProps<{
    holiday?: boolean
  }>(),
  { holiday: false },
)

const store = props.holiday ? useHolidayPatrolSummaryReportsStore() : usePatrolSummaryReportsStore()
const { t, locale } = useI18n()
const exporting = ref(false)
const autoLoadEnabled = ref(false)
const chartCardRef = ref<PatrolSummaryChartExpose | null>(null)
const missedDialogVisible = ref(false)
const slowTimeProblemDialogVisible = ref(false)
const fastTimeProblemDialogVisible = ref(false)
const insufficientDialogVisible = ref(false)
const shiftProblemDialogVisible = ref(false)
const selectedMissedRow = ref<PatrolSummaryReportRow | null>(null)
const selectedSlowTimeProblemRow = ref<PatrolSummaryReportRow | null>(null)
const selectedFastTimeProblemRow = ref<PatrolSummaryReportRow | null>(null)
const selectedInsufficientRow = ref<PatrolSummaryReportRow | null>(null)
const selectedShiftProblemRow = ref<PatrolSummaryReportRow | null>(null)
const selectedMissedDetailRows = ref<PatrolSummaryMissedPatrolDetailRow[]>([])
const selectedSlowTimeProblemDetailRows = ref<PatrolSummaryTimeProblemDetailRow[]>([])
const selectedFastTimeProblemDetailRows = ref<PatrolSummaryTimeProblemDetailRow[]>([])
const selectedInsufficientDetailRows = ref<PatrolSummaryInsufficientPatrolDetailRow[]>([])
const selectedShiftProblemDetailRows = ref<PatrolSummaryShiftProblemDetailRow[]>([])

let filterLoadTimer: ReturnType<typeof setTimeout> | null = null

const groupedRows = computed(() => store.groupedRows)

const pageTitle = computed(() =>
  props.holiday
    ? t('holidayReportData.switchHolidaySummaryReport')
    : t('patrolSummaryReportList.title'),
)

// Holiday pages show an explicit empty message when the filter range has no holiday days.
// outsideHolidayRange only exists on the holiday store; safe since props.holiday short-circuits.
const holidayNoData = computed(
  () =>
    props.holiday &&
    (store as unknown as { outsideHolidayRange?: boolean }).outsideHolidayRange === true &&
    !store.loading,
)

const reportSwitchButtons = computed(() => {
  if (props.holiday) {
    return [
      {
        label: t('holidayReportData.switchHolidaySummaryReport'),
        icon: 'pi pi-chart-line',
        size: 'small',
        severity: (route.name === 'holiday-summary-reports' ? 'info' : 'secondary') as
          | 'info'
          | 'secondary',
        outlined: route.name !== 'holiday-summary-reports',
        onClick: () => router.push({ name: 'holiday-summary-reports' }),
      },
      {
        label: t('holidayReportData.switchHolidayRoutesChartReport'),
        icon: 'pi pi-chart-bar',
        size: 'small',
        severity: (route.name === 'holiday-routes-chart-reports' ? 'info' : 'secondary') as
          | 'info'
          | 'secondary',
        outlined: route.name !== 'holiday-routes-chart-reports',
        onClick: () => router.push({ name: 'holiday-routes-chart-reports' }),
      },
    ]
  }

  return [
    {
      label: t('reportDataButtonSwitch.switchPatrolDetailReport'),
      icon: 'pi pi-file',
      size: 'small',
      severity: 'secondary' as const,
      outlined: true,
      onClick: () => router.push({ name: 'patrol-detail-reports' }),
    },
    {
      label: t('reportDataButtonSwitch.switchPatrolSummaryReport'),
      icon: 'pi pi-chart-line',
      size: 'small',
      severity: 'info' as const,
      outlined: false,
      onClick: () => router.push({ name: 'patrol-summary-reports' }),
    },
    {
      label: t('reportDataButtonSwitch.switchRoutesChartReport'),
      icon: 'pi pi-chart-bar',
      size: 'small',
      severity: 'secondary' as const,
      outlined: true,
      onClick: () => router.push({ name: 'routes-chart-reports' }),
    },
  ]
})

onMounted(async () => {
  const mailRange = parseReportMailDateRange(route.query)
  if (mailRange.hasQuery && mailRange.from && mailRange.to) {
    store.filterDateFrom = mailRange.from
    store.filterDateTo = mailRange.to
  }

  await store.load()
  autoLoadEnabled.value = true
})

onBeforeRouteLeave(() => {
  resetPageState()
})

onBeforeUnmount(() => {
  resetPageState()
})

watch(
  () => [store.filterDateFrom?.getTime() ?? null, store.filterDateTo?.getTime() ?? null],
  () => {
    if (!autoLoadEnabled.value) return
    if (!store.filterDateFrom || !store.filterDateTo) return

    clearFilterLoadTimer()
    filterLoadTimer = setTimeout(async () => {
      await store.load()
    }, 250)
  },
)

function clearFilterLoadTimer() {
  if (filterLoadTimer) {
    clearTimeout(filterLoadTimer)
    filterLoadTimer = null
  }
}

function resetPageState() {
  autoLoadEnabled.value = false
  clearFilterLoadTimer()
  missedDialogVisible.value = false
  slowTimeProblemDialogVisible.value = false
  fastTimeProblemDialogVisible.value = false
  insufficientDialogVisible.value = false
  shiftProblemDialogVisible.value = false
  selectedMissedRow.value = null
  selectedSlowTimeProblemRow.value = null
  selectedFastTimeProblemRow.value = null
  selectedInsufficientRow.value = null
  selectedShiftProblemRow.value = null
  selectedMissedDetailRows.value = []
  selectedSlowTimeProblemDetailRows.value = []
  selectedFastTimeProblemDetailRows.value = []
  selectedInsufficientDetailRows.value = []
  selectedShiftProblemDetailRows.value = []
  store.clearFilters()
}

const selectedMissedPatrolDate = computed(() => selectedMissedRow.value?.date_label ?? '')
const selectedMissedPatrolRows = computed(() => selectedMissedDetailRows.value)
const selectedSlowTimeProblemDate = computed(
  () => selectedSlowTimeProblemRow.value?.date_label ?? '',
)
const selectedSlowTimeProblemRows = computed(() => selectedSlowTimeProblemDetailRows.value)
const selectedFastTimeProblemDate = computed(
  () => selectedFastTimeProblemRow.value?.date_label ?? '',
)
const selectedFastTimeProblemRows = computed(() => selectedFastTimeProblemDetailRows.value)

const selectedInsufficientDate = computed(() => selectedInsufficientRow.value?.date_label ?? '')
const selectedInsufficientRows = computed(() => selectedInsufficientDetailRows.value)
const selectedShiftProblemDate = computed(() => selectedShiftProblemRow.value?.date_label ?? '')
const selectedShiftProblemRows = computed(() => selectedShiftProblemDetailRows.value)

async function openMissedDetails(row: PatrolSummaryReportRow) {
  selectedMissedRow.value = row
  selectedMissedDetailRows.value = (await store.getDetailRows(
    row,
    'missed',
  )) as PatrolSummaryMissedPatrolDetailRow[]
  missedDialogVisible.value = true
}

async function openSlowTimeProblemDetails(row: PatrolSummaryReportRow) {
  selectedSlowTimeProblemRow.value = row
  selectedSlowTimeProblemDetailRows.value = (await store.getDetailRows(
    row,
    'too_slow',
  )) as PatrolSummaryTimeProblemDetailRow[]
  slowTimeProblemDialogVisible.value = true
}

async function openFastTimeProblemDetails(row: PatrolSummaryReportRow) {
  selectedFastTimeProblemRow.value = row
  selectedFastTimeProblemDetailRows.value = (await store.getDetailRows(
    row,
    'too_fast',
  )) as PatrolSummaryTimeProblemDetailRow[]
  fastTimeProblemDialogVisible.value = true
}

async function openInsufficientDetails(row: PatrolSummaryReportRow) {
  selectedInsufficientRow.value = row
  selectedInsufficientDetailRows.value = (await store.getDetailRows(
    row,
    'insufficient',
  )) as PatrolSummaryInsufficientPatrolDetailRow[]
  insufficientDialogVisible.value = true
}

async function openShiftProblemDetails(row: PatrolSummaryReportRow) {
  selectedShiftProblemRow.value = row
  selectedShiftProblemDetailRows.value = (await store.getDetailRows(
    row,
    'shift',
  )) as PatrolSummaryShiftProblemDetailRow[]
  shiftProblemDialogVisible.value = true
}

function onMissedDialogVisibleChange(value: boolean) {
  missedDialogVisible.value = value
  if (!value) {
    selectedMissedRow.value = null
    selectedMissedDetailRows.value = []
  }
}

function onSlowTimeProblemDialogVisibleChange(value: boolean) {
  slowTimeProblemDialogVisible.value = value
  if (!value) {
    selectedSlowTimeProblemRow.value = null
    selectedSlowTimeProblemDetailRows.value = []
  }
}

function onFastTimeProblemDialogVisibleChange(value: boolean) {
  fastTimeProblemDialogVisible.value = value
  if (!value) {
    selectedFastTimeProblemRow.value = null
    selectedFastTimeProblemDetailRows.value = []
  }
}

function onInsufficientDialogVisibleChange(value: boolean) {
  insufficientDialogVisible.value = value
  if (!value) {
    selectedInsufficientRow.value = null
    selectedInsufficientDetailRows.value = []
  }
}

function onShiftProblemDialogVisibleChange(value: boolean) {
  shiftProblemDialogVisible.value = value
  if (!value) {
    selectedShiftProblemRow.value = null
    selectedShiftProblemDetailRows.value = []
  }
}

async function onClear() {
  autoLoadEnabled.value = false
  clearFilterLoadTimer()
  store.clearFilters()
  await store.load()
  autoLoadEnabled.value = true
}

async function onExport() {
  exporting.value = true
  try {
    const { exportPatrolSummaryReportXlsx } =
      await import('@/services/export/patrolSummaryReport.export')
    const chartBase64 = chartCardRef.value?.getBase64Image() || ''

    await exportPatrolSummaryReportXlsx({
      rows: store.rows,
      fileName: `${props.holiday ? 'holiday_' : ''}patrol_summary_reports_${new Date().toISOString().slice(0, 10)}.xlsx`,
      chartBase64,
    })
  } catch (e: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: String(e?.message ?? 'Failed to export patrol summary report.'),
      life: 3000,
    })
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="page-reports space-y-3">
    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div class="text-[26px] font-semibold text-slate-800">
        {{ pageTitle }}
      </div>
      <BaseButtonGroup :buttons="reportSwitchButtons" />
    </div>

    <Toolbar class="mb-4">
      <template #end>
        <BaseIconButton
          icon="pi pi-file-excel"
          :label="t('common.export')"
          iconClass="text-emerald-600"
          size="small"
          severity="secondary"
          outlined
          :loading="exporting"
          :disabled="store.loading || exporting"
          @click="onExport"
        />
      </template>
    </Toolbar>

    <div class="card space-y-4">
      <PatrolSummaryReportFilters
        :modelDateFrom="store.filterDateFrom"
        :modelDateTo="store.filterDateTo"
        :loading="store.loading"
        @update:modelDateFrom="store.filterDateFrom = $event"
        @update:modelDateTo="store.filterDateTo = $event"
        @clear="onClear"
      />

      <div
        v-if="holidayNoData"
        class="flex min-h-[320px] flex-col items-center justify-center gap-3 text-slate-500"
      >
        <i class="pi pi-inbox !text-2xl" aria-hidden="true"></i>
        <div class="text-center text-xl italic">
          {{ t('holidayReportData.noDataFound') }}
        </div>
      </div>
      <PatrolSummaryTable
        v-else
        :groupedRows="groupedRows"
        :loading="store.loading"
        @open-missed-details="openMissedDetails"
        @open-slow-time-problem-details="openSlowTimeProblemDetails"
        @open-fast-time-problem-details="openFastTimeProblemDetails"
        @open-insufficient-details="openInsufficientDetails"
        @open-shift-problem-details="openShiftProblemDetails"
      />
    </div>

    <PatrolSummaryMissedPatrolDialog
      :visible="missedDialogVisible"
      :patrolDate="selectedMissedPatrolDate"
      :rows="selectedMissedPatrolRows"
      @update:visible="onMissedDialogVisibleChange"
    />

    <PatrolSummaryTimeProblemDialog
      :visible="slowTimeProblemDialogVisible"
      :patrolDate="selectedSlowTimeProblemDate"
      :rows="selectedSlowTimeProblemRows"
      :standardTimeLabel="t('PatrolSummaryTimeProblemDialog.maximumTime')"
      @update:visible="onSlowTimeProblemDialogVisibleChange"
    />

    <PatrolSummaryTimeProblemDialog
      :visible="fastTimeProblemDialogVisible"
      :patrolDate="selectedFastTimeProblemDate"
      :rows="selectedFastTimeProblemRows"
      :standardTimeLabel="t('PatrolSummaryTimeProblemDialog.minimumTime')"
      @update:visible="onFastTimeProblemDialogVisibleChange"
    />

    <PatrolSummaryInsufficientPatrolDialog
      :visible="insufficientDialogVisible"
      :shiftDate="selectedInsufficientDate"
      :rows="selectedInsufficientRows"
      @update:visible="onInsufficientDialogVisibleChange"
    />

    <PatrolSummaryShiftProblemDialog
      :visible="shiftProblemDialogVisible"
      :patrolDate="selectedShiftProblemDate"
      :rows="selectedShiftProblemRows"
      @update:visible="onShiftProblemDialogVisibleChange"
    />

    <PatrolSummaryChartCard
      v-if="!holidayNoData"
      ref="chartCardRef"
      :labels="store.chartLabels"
      :datasets="store.chartDatasets"
    />
  </div>
</template>
