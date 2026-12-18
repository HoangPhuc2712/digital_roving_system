<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { useI18n } from 'vue-i18n'

import BaseButton from '@/components/common/buttons/BaseButton.vue'
import BaseInput from '@/components/common/inputs/BaseInput.vue'

import { createHolidayMock, updateHolidayMock } from '@/modules/holidays/holidays.api'

export type HolidayFormMode = 'new' | 'view' | 'edit'

export type HolidayFormModel = {
  id?: number
  name: string
  start_date: Date | null
  end_date: Date | null
  is_active: boolean
  description: string
}

export type HolidayFormSubmitPayload = {
  submit: (actor_id: string) => Promise<void>
}

type HolidayFormState = {
  id?: number
  name: string
  start_date: Date | null
  end_date: Date | null
  is_active: boolean
  description: string
}

const { t } = useI18n()
const props = defineProps<{
  visible: boolean
  mode: HolidayFormMode
  model: HolidayFormModel | null
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'submit', payload: HolidayFormSubmitPayload): void
  (e: 'close'): void
}>()

const isView = computed(() => props.mode === 'view')
const isSubmitting = computed(() => submitLocked.value || Boolean(props.loading))

const title = computed(() => {
  if (props.mode === 'new') return t('holidayForm.newHoliday')
  if (props.mode === 'edit') return t('holidayForm.editHoliday')
  return String(props.model?.name ?? '').trim() || t('holidayForm.holidayDetail')
})

const isActive = computed(() => Boolean(props.model?.is_active))
const statusLabel = computed(() =>
  isActive.value ? t('holidayForm.statusOptions.active') : t('holidayForm.statusOptions.inactive'),
)
const statusSeverity = computed(() => (isActive.value ? 'success' : 'secondary'))
const statusIcon = computed(() => (isActive.value ? 'pi pi-check-circle' : 'pi pi-minus-circle'))

const submitted = ref(false)
const submitLocked = ref(false)

const form = reactive<HolidayFormState>({
  id: undefined,
  name: '',
  start_date: null,
  end_date: null,
  is_active: true,
  description: '',
})

const nameError = computed(() => submitted.value && !String(form.name ?? '').trim())
const startDateError = computed(() => submitted.value && !form.start_date)
const endDateError = computed(() => submitted.value && !form.end_date)
const dateRangeError = computed(
  () =>
    submitted.value &&
    form.start_date != null &&
    form.end_date != null &&
    form.start_date.getTime() > form.end_date.getTime(),
)

function formatDisplayDate(value: Date | null | undefined) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return '—'
  const dd = String(value.getDate()).padStart(2, '0')
  const mm = String(value.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${value.getFullYear()}`
}

watch(
  () => props.loading,
  (loading) => {
    if (!loading) {
      submitLocked.value = false
    }
  },
)

watch(
  () => props.visible,
  (visible) => {
    if (!visible) {
      submitLocked.value = false
    }
  },
)

watch(
  () => props.model,
  (m) => {
    if (!m) return
    submitted.value = false
    form.id = m.id
    form.name = m.name ?? ''
    form.start_date = m.start_date ?? null
    form.end_date = m.end_date ?? null
    form.is_active = Boolean(m.is_active)
    form.description = m.description ?? ''
  },
  { immediate: true },
)

function handleDialogVisibleChange(nextVisible: boolean) {
  if (isSubmitting.value) return
  emit('update:visible', nextVisible)
}

function close() {
  submitted.value = false
  submitLocked.value = false
  emit('update:visible', false)
  emit('close')
}

function submit() {
  if (isSubmitting.value) return

  submitted.value = true

  const name = String(form.name ?? '').trim()
  if (!name || !form.start_date || !form.end_date) return
  if (form.start_date.getTime() > form.end_date.getTime()) return

  submitLocked.value = true

  emit('submit', {
    submit: async (actor_id: string) => {
      const payload = {
        name,
        start_date: form.start_date,
        end_date: form.end_date,
        is_active: Boolean(form.is_active),
        description: String(form.description ?? '').trim(),
        actor_id,
      }

      if (props.mode === 'new') {
        await createHolidayMock(payload)
        return
      }

      if (!form.id) throw new Error('HOLIDAY_NOT_FOUND')

      await updateHolidayMock({ ...payload, id: form.id })
    },
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :style="{ width: '640px', maxWidth: '95vw' }"
    :contentStyle="{ maxHeight: '70vh', overflow: 'auto' }"
    :closable="!isSubmitting"
    :closeOnEscape="!isSubmitting"
    @update:visible="handleDialogVisibleChange"
    @hide="close"
  >
    <template #header>
      <div class="flex items-center gap-2 min-w-0">
        <span class="text-xl font-semibold text-slate-800 truncate">{{ title }}</span>
        <Tag
          v-if="isView"
          :value="statusLabel"
          :severity="statusSeverity"
          :icon="statusIcon"
          class="shrink-0"
        />
      </div>
    </template>

    <div v-if="!model" class="text-slate-500">{{ t('holidayForm.noData') }}.</div>

    <div v-else class="space-y-4">
      <div v-if="!isView">
        <label class="block text-sm text-slate-600 mb-1">{{ t('holidayForm.holidayName') }}</label>
        <BaseInput
          v-model="form.name"
          label=""
          size="small"
          :placeholder="t('holidayForm.enterName')"
          :hasError="nameError"
          :message="t('holidayForm.error.nameRequired')"
        />
      </div>

      <template v-if="isView">
        <!-- Start/end clusters left/right with a connecting line + calendar icon in the middle -->
        <div class="flex items-center gap-3">
          <div class="min-w-0">
            <label class="block text-base text-slate-600 mb-1">{{
              t('holidayForm.startDate')
            }}</label>
            <div class="text-slate-800 font-semibold text-xl">
              {{ formatDisplayDate(form.start_date) }}
            </div>
          </div>

          <div class="flex-1 h-px bg-slate-300" aria-hidden="true"></div>
          <i class="pi pi-calendar-clock text-slate-500 !text-lg" aria-hidden="true"></i>
          <div class="flex-1 h-px bg-slate-300" aria-hidden="true"></div>

          <div class="min-w-0 text-right">
            <label class="block text-base text-slate-600 mb-1">{{
              t('holidayForm.endDate')
            }}</label>
            <div class="text-slate-800 font-semibold text-xl">
              {{ formatDisplayDate(form.end_date) }}
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div>
          <label class="block text-sm text-slate-600 mb-1">{{ t('holidayForm.startDate') }}</label>
          <DatePicker
            v-model="form.start_date"
            class="w-full"
            :class="{ 'p-invalid': startDateError || dateRangeError }"
            size="small"
            dateFormat="dd/mm/yy"
            :showTime="false"
            manualInput
            showIcon
            :placeholder="t('holidayForm.selectStartDate')"
          />
          <div v-if="startDateError" class="text-sm text-red-500 mt-1">
            {{ t('holidayForm.error.startDateRequired') }}
          </div>
        </div>

        <div>
          <label class="block text-sm text-slate-600 mb-1">{{ t('holidayForm.endDate') }}</label>
          <DatePicker
            v-model="form.end_date"
            class="w-full"
            :class="{ 'p-invalid': endDateError || dateRangeError }"
            size="small"
            dateFormat="dd/mm/yy"
            :showTime="false"
            manualInput
            showIcon
            :placeholder="t('holidayForm.selectEndDate')"
          />
          <div v-if="endDateError" class="text-sm text-red-500 mt-1">
            {{ t('holidayForm.error.endDateRequired') }}
          </div>
          <div v-else-if="dateRangeError" class="text-sm text-red-500 mt-1">
            {{ t('holidayForm.error.invalidRange') }}
          </div>
        </div>
      </template>

      <div v-if="!isView">
        <label class="block text-sm text-slate-600 mb-1">{{ t('holidayForm.status') }}</label>
        <Select
          v-model="form.is_active"
          class="w-full"
          :options="[
            { label: t('holidayForm.statusOptions.active'), value: true },
            { label: t('holidayForm.statusOptions.inactive'), value: false },
          ]"
          optionLabel="label"
          optionValue="value"
          size="small"
          :placeholder="t('holidayForm.selectStatus')"
        />
      </div>

      <div>
        <label class="block text-sm text-slate-600 mb-1">{{ t('holidayForm.description') }}</label>
        <div v-if="isView" class="text-slate-800 font-semibold">{{ form.description || '—' }}</div>
        <BaseInput
          v-else
          v-model="form.description"
          label=""
          size="small"
          :placeholder="t('holidayForm.enterDescription')"
        />
      </div>

      <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
        <BaseButton
          :label="t('common.cancel')"
          size="small"
          severity="danger"
          outlined
          :disabled="isSubmitting"
          @click="close"
        />
        <BaseButton
          v-if="!isView"
          :label="t('common.submit')"
          size="small"
          severity="success"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="submit"
        />
      </div>
    </div>
  </Dialog>
</template>
