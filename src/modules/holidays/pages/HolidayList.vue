<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'

import Column from 'primevue/column'
import Tag from 'primevue/tag'

import { useHolidaysStore } from '@/modules/holidays/holidays.store'
import { useAuthStore } from '@/stores/auth.store'
import type { HolidayRow } from '@/modules/holidays/holidays.types'
import { deleteHolidayMock, fetchHolidayById, parseDateOnly } from '@/modules/holidays/holidays.api'

import BaseIconButton from '@/components/common/buttons/BaseIconButton.vue'
import BaseDataTable from '@/components/common/BaseDataTable.vue'

import HolidayForm, {
  type HolidayFormMode,
  type HolidayFormModel,
} from '@/modules/holidays/components/HolidayForm.vue'
import BaseConfirmDelete from '@/components/common/BaseConfirmDelete.vue'
import { usePagination } from '@/composables/usePagination'

const toast = useToast()
const store = useHolidaysStore()
const auth = useAuthStore()
const { t, locale } = useI18n()

const canManage = computed(() => auth.isAdminUser && auth.canAccess('holidays.manage'))
const exporting = ref(false)

const confirmDeleteVisible = ref(false)
const confirmDeleteMessage = ref('')
const confirmDeleteLoading = ref(false)
const pendingDeleteAction = ref<null | (() => Promise<void>)>(null)

const { onPage } = usePagination({
  load: () => store.load(),
  setFirst: (first) => store.setFirst(first),
  setPage: (first, rows) => store.setPage(first, rows),
})

onMounted(async () => {
  await store.load()
})

function formatDisplayDate(value?: string) {
  const d = parseDateOnly(value)
  if (!d) return '—'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${d.getFullYear()}`
}

function formatDateTime(iso?: string) {
  const raw = String(iso ?? '')
  if (!raw) return '—'
  const d = new Date(raw)
  if (!Number.isFinite(d.getTime())) return raw

  const pad2 = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function statusLabel(isActive: boolean) {
  return isActive ? t('holidayForm.statusOptions.active') : t('holidayForm.statusOptions.inactive')
}

function statusSeverity(isActive: boolean) {
  return isActive ? 'success' : 'secondary'
}

function clearAll() {
  store.clearFilters()
  void store.load()
}

async function onExport() {
  exporting.value = true
  try {
    const { exportHolidaysXlsx } = await import('@/services/export/holidays.export')

    await exportHolidaysXlsx({
      rows: await store.getRowsForExport(),
      fileName: `holidays_${new Date().toISOString().slice(0, 10)}.xlsx`,
    })
  } catch (e: any) {
    toast.add({
      severity: 'error',
      summary: t('common.error'),
      detail: String(e?.message ?? t('holidayList.errors.exportFailed')),
      life: 3000,
    })
  } finally {
    exporting.value = false
  }
}

const selectedHolidays = ref<HolidayRow[] | null>(null)

const formVisible = ref(false)
const formMode = ref<HolidayFormMode>('view')
const formModel = ref<HolidayFormModel | null>(null)
const formSubmitting = ref(false)

function mapRowToFormModel(row: HolidayRow): HolidayFormModel {
  return {
    id: row.id,
    name: row.name,
    start_date: parseDateOnly(row.start_date),
    end_date: parseDateOnly(row.end_date),
    is_active: row.is_active,
    description: row.description,
  }
}

function openNew() {
  formMode.value = 'new'
  formModel.value = {
    name: '',
    start_date: null,
    end_date: null,
    is_active: true,
    description: '',
  }
  formVisible.value = true
}

async function hydrateFormModel(row: HolidayRow) {
  try {
    return mapRowToFormModel((await fetchHolidayById(row.id)) ?? row)
  } catch {
    return mapRowToFormModel(row)
  }
}

async function openView(row: HolidayRow) {
  formMode.value = 'view'
  formModel.value = await hydrateFormModel(row)
  formVisible.value = true
}

async function openEdit(row: HolidayRow) {
  formMode.value = 'edit'
  formModel.value = await hydrateFormModel(row)
  formVisible.value = true
}

function openDeleteConfirm(message: string, action: () => Promise<void>) {
  confirmDeleteMessage.value = message
  pendingDeleteAction.value = action
  confirmDeleteVisible.value = true
}

async function onConfirmDelete() {
  if (!pendingDeleteAction.value || confirmDeleteLoading.value) return

  confirmDeleteLoading.value = true
  try {
    await pendingDeleteAction.value()
    confirmDeleteVisible.value = false
    pendingDeleteAction.value = null
  } finally {
    confirmDeleteLoading.value = false
  }
}

function closeDeleteConfirm() {
  confirmDeleteVisible.value = false
  confirmDeleteLoading.value = false
  pendingDeleteAction.value = null
}

function onDelete(row: HolidayRow) {
  openDeleteConfirm(
    `${t('holidayList.errors.areYouSure')} ${row.code ? `${row.code} - ` : ''}${row.name}?`,
    async () => {
      try {
        await deleteHolidayMock({ id: row.id, actor_id: auth.user?.user_id ?? '' })
        await store.load()
        selectedHolidays.value = null
        toast.add({
          severity: 'success',
          summary: t('common.deleted'),
          detail: t('holidayList.success.deleteDetail'),
          life: 2000,
        })
      } catch (e: any) {
        toast.add({
          severity: 'error',
          summary: t('common.error'),
          detail: String(e?.message ?? t('holidayList.errors.deleteFailed')),
          life: 3000,
        })
        throw e
      }
    },
  )
}

function onDeleteSelected() {
  const sel = selectedHolidays.value ?? []
  if (!sel.length) return

  openDeleteConfirm(
    `${t('holidayList.errors.areYouSureMultiple')} ${sel.length} ${t('holidayList.errors.selectedHolidays')}?`,
    async () => {
      try {
        const actor = auth.user?.user_id ?? ''
        for (const row of sel) {
          await deleteHolidayMock({ id: row.id, actor_id: actor })
        }
        await store.load()
        selectedHolidays.value = null
        toast.add({
          severity: 'success',
          summary: t('common.deleted'),
          detail: t('holidayList.success.deleteDetailMultiple'),
          life: 2000,
        })
      } catch (e: any) {
        toast.add({
          severity: 'error',
          summary: t('common.error'),
          detail: String(e?.message ?? t('holidayList.errors.deleteFailed')),
          life: 3000,
        })
        throw e
      }
    },
  )
}

async function handleHolidayFormSubmit(payload: { submit: (actor_id: string) => Promise<void> }) {
  if (formSubmitting.value) return

  const actor = auth.user?.user_id ?? ''
  if (!actor) return

  formSubmitting.value = true

  try {
    await payload.submit(actor)
    await store.load()

    formVisible.value = false
    formModel.value = null
    selectedHolidays.value = null

    toast.add({
      severity: 'success',
      summary: t('common.save'),
      detail: t('holidayList.success.savedDetail'),
      life: 2000,
    })
  } catch (e: any) {
    const msg = String(e?.message ?? '')

    if (msg.startsWith('MISSING_FIELDS:')) {
      const fields = msg.replace('MISSING_FIELDS:', '').trim()
      toast.add({
        severity: 'warn',
        summary: 'Validation',
        detail: fields ? `Please fill: ${fields}.` : 'Please fill required fields.',
        life: 3200,
      })
      return
    }

    toast.add({
      severity: 'error',
      summary: t('common.error'),
      detail: msg || t('holidayList.errors.saveFailed'),
      life: 3500,
    })
  } finally {
    formSubmitting.value = false
  }
}
</script>

<template>
  <div class="space-y-3">
    <div class="text-[26px] font-semibold text-slate-800">{{ t('holidayList.title') }}</div>

    <BaseDataTable
      :key="`holiday-list-table-${locale}`"
      title="Holidays"
      :value="store.displayRows"
      :loading="store.loading"
      dataKey="id"
      v-model:selection="selectedHolidays"
      :rows="store.rowsPerPage"
      :first="store.first"
      lazy
      :totalRecords="store.totalRecords"
      :showSearch="false"
      @clear="clearAll"
      @page="onPage"
    >
      <template v-if="canManage" #toolbar-start>
        <div class="flex gap-2">
          <BaseIconButton
            icon="pi pi-plus"
            :label="t('common.new')"
            size="small"
            severity="success"
            :disabled="!canManage"
            @click="openNew"
          />
          <BaseIconButton
            icon="pi pi-trash"
            :label="t('common.delete')"
            size="small"
            severity="danger"
            outlined
            :disabled="!canManage || !(selectedHolidays && selectedHolidays.length)"
            @click="onDeleteSelected"
          />
        </div>
      </template>

      <template #toolbar-end>
        <div class="flex justify-end">
          <BaseIconButton
            icon="pi pi-file-excel"
            :label="t('common.export')"
            iconClass="text-emerald-600"
            size="small"
            severity="secondary"
            outlined
            :loading="exporting"
            :disabled="exporting"
            @click="onExport"
          />
        </div>
      </template>

      <Column
        v-if="canManage"
        selectionMode="multiple"
        style="width: 3rem"
        :exportable="false"
        sortDisabled
      />

      <Column field="code" :header="t('holidayList.holidayCode')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ data.code || '—' }}</div>
        </template>
      </Column>

      <Column field="name" :header="t('holidayList.holidayName')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ data.name }}</div>
        </template>
      </Column>

      <Column field="start_date" :header="t('holidayList.startDate')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ formatDisplayDate(data.start_date) }}</div>
        </template>
      </Column>

      <Column field="end_date" :header="t('holidayList.endDate')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ formatDisplayDate(data.end_date) }}</div>
        </template>
      </Column>

      <Column :header="t('holidayList.status')" sortDisabled>
        <template #body="{ data }">
          <Tag
            :value="statusLabel(Boolean(data.is_active))"
            :severity="statusSeverity(Boolean(data.is_active))"
          />
        </template>
      </Column>

      <Column
        field="description"
        :header="t('holidayList.description')"
        sortDisabled
        style="max-width: 14rem"
      >
        <template #body="{ data }">
          <div class="text-slate-800">{{ data.description || '—' }}</div>
        </template>
      </Column>

      <Column field="created_at" :header="t('holidayList.createdAt')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ formatDateTime(data.created_at) }}</div>
        </template>
      </Column>

      <Column field="updated_at" :header="t('holidayList.updatedAt')" sortDisabled>
        <template #body="{ data }">
          <div class="text-slate-800">{{ formatDateTime(data.updated_at) }}</div>
        </template>
      </Column>

      <Column :header="t('common.action')" :exportable="false" sortDisabled>
        <template #body="{ data }">
          <div class="flex gap-2 justify-start">
            <BaseIconButton
              icon="pi pi-eye"
              size="small"
              severity="info"
              outlined
              rounded
              @click="openView(data)"
            />
            <BaseIconButton
              v-if="canManage"
              icon="pi pi-pencil"
              size="small"
              severity="secondary"
              outlined
              rounded
              @click="openEdit(data)"
            />
            <BaseIconButton
              v-if="canManage"
              icon="pi pi-trash"
              size="small"
              severity="danger"
              outlined
              rounded
              @click="onDelete(data)"
            />
          </div>
        </template>
      </Column>
    </BaseDataTable>

    <BaseConfirmDelete
      :header="t('common.confirmDeleteHeader')"
      :visible="confirmDeleteVisible"
      :message="confirmDeleteMessage"
      :loading="confirmDeleteLoading"
      @update:visible="confirmDeleteVisible = $event"
      @cancel="closeDeleteConfirm"
      @confirm="onConfirmDelete"
    />

    <HolidayForm
      v-model:visible="formVisible"
      :mode="formMode"
      :model="formModel"
      :loading="formSubmitting"
      @submit="handleHolidayFormSubmit"
      @close="formModel = null"
    />
  </div>
</template>
