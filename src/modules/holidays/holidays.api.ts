import type { AxiosError } from 'axios'
import { http } from '@/services/http/axios'
import { endpoints } from '@/services/http/endpoints'
import {
  appendPageParams,
  normalizePagedData,
  type ApiPageParams,
  type ApiPagedResult,
} from '@/utils/pagination'
import type { HolidayRow } from './holidays.types'

type ApiEnvelope<T> = {
  data: T
  success: boolean
  message: string
}

type ApiHolidayItem = {
  id: number
  status?: number
  code?: string
  name: string
  startDate?: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD
  isActive?: boolean
  description?: string
  createdAt?: string
  createdBy?: string
  updatedAt?: string
  updatedBy?: string
}

function nowIso() {
  return new Date().toISOString()
}

function ensureSuccess<T>(payload: any): ApiEnvelope<T> {
  const e = payload as ApiEnvelope<T>
  if (!e || typeof e !== 'object' || !('success' in e)) throw new Error('API_ERROR')
  if (!e.success) throw new Error(String((e as any).message ?? 'API_ERROR') || 'API_ERROR')
  return e
}

// "2026-12-16" (local, không dùng toISOString vì lệch múi giờ)
export function toDateOnlyString(value: Date | null | undefined) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return ''
  const y = value.getFullYear()
  const m = String(value.getMonth() + 1).padStart(2, '0')
  const d = String(value.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDateOnly(value?: string | null) {
  const m = String(value ?? '')
    .slice(0, 10)
    .match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function mapHolidayItem(v: ApiHolidayItem): HolidayRow {
  return {
    id: Number(v.id ?? 0),
    status: Number(v.status ?? 0),
    code: String(v.code ?? ''),
    name: String(v.name ?? ''),
    start_date: String(v.startDate ?? ''),
    end_date: String(v.endDate ?? ''),
    is_active: Boolean(v.isActive ?? false),
    description: String(v.description ?? ''),
    created_at: v.createdAt ?? nowIso(),
    updated_at: v.updatedAt ?? nowIso(),
    _q: `${v.code ?? ''} ${v.name ?? ''}`.toLowerCase().trim(),
  }
}

export async function fetchHolidayRowsPaged(
  params: ApiPageParams = {},
): Promise<ApiPagedResult<HolidayRow>> {
  const body: Record<string, any> = {}
  appendPageParams(body, params)

  const res = await http.post(endpoints.holiday.queryResult, body)
  const payload = ensureSuccess<any>(res.data).data
  const paged = normalizePagedData<ApiHolidayItem>(payload)

  return {
    ...paged,
    items: paged.items
      .map(mapHolidayItem)
      .sort((a, b) => Number(a.id ?? 0) - Number(b.id ?? 0)),
  }
}

export async function fetchHolidayById(id: number) {
  const res = await http.get(endpoints.holiday.getOne(id))
  return mapHolidayItem(ensureSuccess<ApiHolidayItem>(res.data).data)
}

// Unpaged holiday list used by the holiday report pages to validate filter ranges.
export async function fetchHolidayBaseList(): Promise<HolidayRow[]> {
  try {
    const res = await http.post(endpoints.holiday.getBaseList, {})
    const env = ensureSuccess<ApiHolidayItem[] | ApiHolidayItem | { items?: ApiHolidayItem[] }>(
      res.data,
    )
    return normalizePagedData<ApiHolidayItem>(env.data).items.map(mapHolidayItem)
  } catch {
    // Without holiday ranges the holiday pages must show empty data (fail closed).
    return []
  }
}

// Intersect the filter range with the union of holiday date ranges.
// Returns null when the filter overlaps no holiday day (=> empty report data).
export function intersectRangeWithHolidays(
  from: Date,
  to: Date,
  holidays: HolidayRow[],
): { from: Date; to: Date } | null {
  let result: { from: Date; to: Date } | null = null

  for (const holiday of holidays) {
    const start = parseDateOnly(holiday.start_date)
    const end = parseDateOnly(holiday.end_date)
    if (!start || !end) continue

    const overlapStart = start.getTime() > from.getTime() ? start : from
    const overlapEnd = end.getTime() < to.getTime() ? end : to
    if (overlapStart.getTime() > overlapEnd.getTime()) continue

    if (!result) {
      result = { from: new Date(overlapStart), to: new Date(overlapEnd) }
      continue
    }

    if (overlapStart.getTime() < result.from.getTime()) result.from = new Date(overlapStart)
    if (overlapEnd.getTime() > result.to.getTime()) result.to = new Date(overlapEnd)
  }

  return result
}

export async function createHolidayMock(payload: {
  name: string
  start_date: Date | null
  end_date: Date | null
  is_active: boolean
  description: string
  actor_id: string
}) {
  const body = {
    name: payload.name.trim(),
    startDate: toDateOnlyString(payload.start_date),
    endDate: toDateOnlyString(payload.end_date),
    isActive: payload.is_active,
    description: payload.description.trim(),
    createdBy: payload.actor_id,
    updatedBy: payload.actor_id,
  }

  try {
    const res = await http.post(endpoints.holiday.create, body)
    const env = ensureSuccess<boolean>(res.data)
    return env.data === true
  } catch (e) {
    const err = e as AxiosError<any>
    const msg = String(err?.response?.data?.message ?? '')
    if (msg) throw new Error(msg)
    throw e
  }
}

export async function updateHolidayMock(payload: {
  id: number
  name: string
  start_date: Date | null
  end_date: Date | null
  is_active: boolean
  description: string
  actor_id: string
}) {
  const body = {
    name: payload.name.trim(),
    startDate: toDateOnlyString(payload.start_date),
    endDate: toDateOnlyString(payload.end_date),
    isActive: payload.is_active,
    description: payload.description.trim(),
    updatedBy: payload.actor_id,
  }

  try {
    const res = await http.patch(endpoints.holiday.update(payload.id), body)
    const env = ensureSuccess<boolean>(res.data)
    return env.data === true
  } catch (e) {
    const err = e as AxiosError<any>
    const msg = String(err?.response?.data?.message ?? '')
    if (msg) throw new Error(msg)
    throw e
  }
}

export async function deleteHolidayMock(payload: { id: number; actor_id: string }) {
  const body = { updatedBy: payload.actor_id }

  try {
    const res = await http.delete(endpoints.holiday.delete(payload.id), { data: body })
    const env = ensureSuccess<boolean>(res.data)
    return env.data === true
  } catch (e) {
    const err = e as AxiosError<any>
    const msg = String(err?.response?.data?.message ?? '')
    if (msg) throw new Error(msg)
    throw e
  }
}
