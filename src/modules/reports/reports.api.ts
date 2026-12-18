import type { AxiosError } from 'axios'
import { http } from '@/services/http/axios'
import { endpoints } from '@/services/http/endpoints'
import { normalizeImageSource } from '@/utils/base64'

import type {
  CtpatReportRow,
  GpsLogRow,
  IncorrectScanLogRow,
  PatrolDetailReportRow,
  PatrolSummaryDetailKind,
  PatrolSummaryInsufficientPatrolDetailRow,
  PatrolSummaryMissedPatrolDetailRow,
  PatrolSummaryReportRow,
  PatrolSummaryShiftProblemDetailRow,
  PatrolSummaryTimeProblemDetailRow,
  ReportImage,
  ReportNoteGroup,
  ReportRow,
  RoutesChartShiftNode,
} from './reports.types'

type ApiEnvelope<T> = {
  data: T
  success: boolean
  message: string
}

type ApiGroupedReportImage = {
  priId?: number
  prId?: number
  priImage?: string
  priUrl?: string
  priImageType?: string
}

type ApiReportImage = {
  priId?: number
  prId?: number
  priGroup?: number
  priImageNote?: string
  priImage?: string
  priUrl?: string
  priImageType?: string
}

type ApiNoteGroup = {
  prGroup?: number
  priImageNote?: string
  reportImages?: ApiGroupedReportImage[]
}

type ApiPointReportView = {
  prId?: number
  prStatus?: number
  prHasProblem?: boolean
  prNote?: string

  cpId?: number
  cpCode?: string
  cpName?: string
  cpDescription?: string

  areaId?: number
  areaCode?: string
  areaName?: string

  scanAt?: string
  realitySecond?: number
  realityHours?: number
  realityMinutes?: number
  realitySeconds?: number

  routeId?: number
  routeCode?: string
  routeName?: string
  rdId?: number
  planSecond?: number
  planHours?: number
  planMinutes?: number
  planSeconds?: number

  timeProblem?: boolean
  shiftProblem?: boolean
  psId?: number
  psDay?: number
  psMonth?: number
  psYear?: number
  psHourFrom?: number
  psHourTo?: number
  psShift?: string
  rpShiftStr?: string
  reportTimeFrom?: string
  reportTimeTo?: string
  rpLat?: number
  rpLng?: number
  rpLong?: number
  prLat?: number
  prLong?: number
  reportAt?: string
  reportBy?: string
  reportName?: string
  updatedAt?: string
  updatedBy?: string
  updatedName?: string

  noteGroups?: ApiNoteGroup[]
}

type ApiCtpatReportView = {
  prId?: number
  areaName?: string
  checkPointName?: string
  cpPriority?: number
  startAt?: string
  endAt?: string
  scanAt?: string
  reportName?: string
  routeId?: number
  routeName?: string
}

type ApiIncorrectScanLogView = {
  scqlId?: number
  psId?: number
  psStartAt?: string
  psEndAt?: string
  routeId?: number
  routeCode?: string
  routeName?: string
  wrongCpId?: number
  wrongCpCode?: string
  wrongCpName?: string
  correctCpId?: number
  correctCpCode?: string
  correctCpName?: string
  createdAt?: string
  createdName?: string
}

type ApiPatrolShiftPointReport = {
  prId?: number
  prStatus?: number
  prHasProblem?: boolean
  cpName?: string
  psId?: number
  reportAt?: string
  reportName?: string
  timeProblem?: boolean
  shiftProblem?: boolean
  rpLat?: number
  rpLng?: number
  rpLong?: number
}

type ApiPatrolShiftReportView = {
  psId?: number
  routeId?: number
  routeCode?: string
  routeName?: string
  areaId?: number
  timeProblem?: boolean
  timeFastProblem?: boolean
  timeSlowProblem?: boolean
  pointProblem?: boolean
  reportTimeFrom?: string
  reportTimeTo?: string
  reportName?: string
  pointReports?: ApiPatrolShiftPointReport[]
}

type ApiPlannedPatrolShiftRouteDetail = {
  rdId?: number
  routeId?: number
  cpId?: number
  cpCode?: string
  cpName?: string
  rdSecond?: number
  rdMinute?: number
  rdPriority?: number
}

type ApiPlannedPatrolShiftView = {
  psId?: number
  psDay?: number
  psMonth?: number
  psYear?: number
  psHourFrom?: number
  psHourTo?: number
  psShift?: string
  rpShiftStr?: string
  psFrom?: string | number
  psTo?: string | number
  psStartAt?: string | null
  psEndAt?: string | null
  routeId?: number
  routeCode?: string
  routeName?: string
  areaId?: number
  roleId?: number
  planMinSecond?: number
  planMaxSecond?: number
  planMinHours?: number
  planMaxHours?: number
  planMinMinutes?: number
  planMaxMinutes?: number
  planMinSeconds?: number
  planMaxSeconds?: number
  realitySecond?: number
  realityHours?: number
  realityMinutes?: number
  realitySeconds?: number
  timeFastProblem?: boolean
  timeSlowProblem?: boolean
  shiftProblem?: boolean
  planPoint?: number
  realityPoint?: number
  pointProblem?: boolean
  isComplete?: boolean
  reportdBy?: string
  reportName?: string
  routeDetails?: ApiPlannedPatrolShiftRouteDetail[]
}

type PatrolSummaryDetailContext = {
  areaName: string
  actualViewMap: Map<number, ApiPatrolShiftReportView>
  missedRows: ApiPlannedPatrolShiftView[]
  tooSlowRows: ApiPlannedPatrolShiftView[]
  tooFastRows: ApiPlannedPatrolShiftView[]
  insufficientRows: ApiPlannedPatrolShiftView[]
  shiftProblemRows: ApiPlannedPatrolShiftView[]
  detailRowsCache: Partial<
    Record<
      PatrolSummaryDetailKind,
      | PatrolSummaryMissedPatrolDetailRow[]
      | PatrolSummaryTimeProblemDetailRow[]
      | PatrolSummaryInsufficientPatrolDetailRow[]
      | PatrolSummaryShiftProblemDetailRow[]
    >
  >
}

type ApiPageParams = {
  page?: number
  pageSize?: number
}

type ApiQueryResultData<T> = {
  items?: T[]
  totalCount?: number
  page?: number
  pageSize?: number
  totalPage?: number
  hasNextPage?: boolean
  hasPreviousPage?: boolean
}

type ApiPagedResult<T> = {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPage: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

type FetchCtpatReportRowsParams = ApiPageParams & {
  reportAtFrom?: Date | null
  reportAtTo?: Date | null
  areaId?: number | null
  routeId?: number | null
  areaName?: string | null
  routeName?: string | null
}

const plannedPatrolShiftDayCache = new Map<string, ApiPlannedPatrolShiftView[]>()
const plannedPatrolShiftDayPromiseCache = new Map<string, Promise<ApiPlannedPatrolShiftView[]>>()
const patrolSummaryDetailContextCache = new Map<string, PatrolSummaryDetailContext>()

type ApiAreaBase = {
  areaId?: number
  areaCode?: string
  areaName?: string
  id?: number
  code?: string
  name?: string
}

type ApiCheckpointBase = {
  cpId?: number
  cpCode?: string
  cpName?: string
  areaId?: number
  areaCode?: string
  areaName?: string
}

type ApiCheckpointViewOption = {
  cpId?: number
  cpCode?: string
  cpName?: string
  cpKeyword?: string
  areaId?: number
  areaCode?: string
  areaName?: string
  roleIdStr?: string
  id?: number
  code?: string
  name?: string
}

type ApiUserViewOption = {
  userId?: string
  userName?: string
  userCode?: string
  userKeyword?: string
  userRoleIsAdmin?: boolean
  id?: string
  name?: string
  code?: string
  roleIsAdmin?: boolean
  isAdmin?: boolean
}

type ApiRouteFilterView = {
  routeId?: number
  routeCode?: string
  routeName?: string
  areaId?: number
  areaCode?: string
  areaName?: string
  id?: number
  code?: string
  name?: string
}

function ensureSuccess<T>(payload: any): ApiEnvelope<T> {
  const e = payload as ApiEnvelope<T>
  if (!e || typeof e !== 'object' || !('success' in e)) throw new Error('API_ERROR')
  if (!e.success) throw new Error(String(e.message ?? 'API_ERROR') || 'API_ERROR')
  return e
}

function nowIso() {
  return new Date().toISOString()
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) return value
  if (value == null) return []
  return [value]
}

function normalizePagedData<T>(
  value: T | T[] | ApiQueryResultData<T> | null | undefined,
): ApiPagedResult<T> {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'items' in value) {
    const data = value as ApiQueryResultData<T>
    const items = asArray(data.items ?? [])
    const totalCount = Number(data.totalCount ?? items.length)
    const page = Number(data.page ?? 0)
    const pageSize = Number(data.pageSize ?? items.length)
    const totalPage = Number(
      data.totalPage ?? (pageSize > 0 ? Math.ceil(totalCount / pageSize) : 1),
    )

    return {
      items,
      totalCount: Number.isFinite(totalCount) ? totalCount : items.length,
      page: Number.isFinite(page) ? page : 0,
      pageSize: Number.isFinite(pageSize) ? pageSize : items.length,
      totalPage: Number.isFinite(totalPage) ? totalPage : 1,
      hasNextPage: Boolean(data.hasNextPage),
      hasPreviousPage: Boolean(data.hasPreviousPage),
    }
  }

  const items = asArray(value as T | T[] | null | undefined)

  return {
    items,
    totalCount: items.length,
    page: 0,
    pageSize: items.length,
    totalPage: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  }
}

function appendPageParams(body: Record<string, any>, params: ApiPageParams = {}) {
  if (params.page != null && Number.isFinite(Number(params.page))) {
    body.page = Number(params.page)
  }

  if (params.pageSize != null && Number.isFinite(Number(params.pageSize))) {
    body.pageSize = Number(params.pageSize)
  }
}

function parseRoleIds(roleIdStr?: string): number[] {
  return String(roleIdStr ?? '')
    .split(/[;,|\s]+/)
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value > 0)
}

function normalizeImageSrc(rawValue: string, extValue?: string) {
  return normalizeImageSource(rawValue, {
    fallbackExt:
      String(extValue ?? 'jpeg')
        .trim()
        .toLowerCase() || 'jpeg',
  })
}

function getApiReportImageSource(img: { priImage?: string; priUrl?: string }) {
  return String(img?.priUrl ?? img?.priImage ?? '')
}

function normalizeFlatImage(img: ApiReportImage, fallbackIndex = 0): ReportImage {
  const src = normalizeImageSrc(getApiReportImageSource(img), img?.priImageType)

  return {
    pri_id: Number(img?.priId ?? fallbackIndex + 1),
    pr_id: Number(img?.prId ?? 0),
    pri_group: Number(img?.priGroup ?? 0),
    pri_image_note: String(img?.priImageNote ?? ''),
    pri_image: src,
    pri_image_type:
      String(img?.priImageType ?? 'jpeg')
        .trim()
        .toLowerCase() || 'jpeg',
  }
}

function normalizeNoteGroups(view: ApiPointReportView): ReportNoteGroup[] {
  const rawGroups = Array.isArray(view.noteGroups) ? view.noteGroups : []
  const prId = Number(view.prId ?? 0)

  return rawGroups.map((group, groupIndex) => {
    const rawImages = Array.isArray(group.reportImages) ? group.reportImages : []
    const reportImages = rawImages
      .map((img, imageIndex) => ({
        pri_id: Number(img?.priId ?? groupIndex * 1000 + imageIndex + 1),
        pr_id: Number(img?.prId ?? prId),
        pri_group: Number(group?.prGroup ?? groupIndex + 1),
        pri_image_note: String(group?.priImageNote ?? ''),
        pri_image: normalizeImageSrc(getApiReportImageSource(img), img?.priImageType),
        pri_image_type:
          String(img?.priImageType ?? 'jpeg')
            .trim()
            .toLowerCase() || 'jpeg',
      }))
      .filter((x) => !!x.pri_image)

    return {
      pr_group: Number(group?.prGroup ?? groupIndex + 1),
      pri_image_note: String(group?.priImageNote ?? ''),
      report_images: reportImages,
    }
  })
}

function flattenNoteGroups(noteGroups: ReportNoteGroup[]): ReportImage[] {
  return noteGroups.flatMap((group) => group.report_images)
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function formatHms(hours: number, minutes: number, seconds: number) {
  const h = Number.isFinite(hours) ? Math.max(0, hours) : 0
  const m = Number.isFinite(minutes) ? Math.max(0, minutes) : 0
  const s = Number.isFinite(seconds) ? Math.max(0, seconds) : 0
  return `${h}:${pad2(m)}:${pad2(s)}`
}

function formatHourMinute24h(hour: number, minute = 0) {
  const normalizedHour = ((Math.trunc(hour) % 24) + 24) % 24
  const normalizedMinute = Math.max(0, Math.min(59, Math.trunc(minute)))
  return `${normalizedHour}:${String(normalizedMinute).padStart(2, '0')}`
}

function formatShiftDatePrefix(view: ApiPlannedPatrolShiftView) {
  const day = Number(view.psDay ?? 0)
  const month = Number(view.psMonth ?? 0)
  const year = Number(view.psYear ?? 0)

  if (!day || !month || !year) return ''
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseShiftValueTo24h(value: unknown, fallbackMinute = 0): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return formatHourMinute24h(value, fallbackMinute)
  }

  const raw = String(value ?? '').trim()
  if (!raw) return ''

  const isoTimeMatch = raw.match(/T(\d{1,2}):(\d{2})/)
  if (isoTimeMatch) {
    const hh = Number(isoTimeMatch[1] ?? 0)
    const mm = Number(isoTimeMatch[2] ?? 0)
    if (Number.isFinite(hh) && Number.isFinite(mm)) {
      return formatHourMinute24h(hh, mm)
    }
  }

  const timeMatch = raw.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?$/)
  if (timeMatch) {
    const hh = Number(timeMatch[1] ?? 0)
    const minuteRaw = timeMatch[2]
    const mm = minuteRaw == null || minuteRaw === '' ? fallbackMinute : Number(minuteRaw)
    if (Number.isFinite(hh) && Number.isFinite(mm)) {
      return formatHourMinute24h(hh, mm)
    }
  }

  const dateParsed = new Date(raw)
  if (Number.isFinite(dateParsed.getTime())) {
    return formatHourMinute24h(dateParsed.getHours(), dateParsed.getMinutes())
  }

  return raw
}

function extractShiftTimeRange(view: ApiPlannedPatrolShiftView): string {
  const startTime =
    parseShiftValueTo24h(view.psFrom, 0) ||
    (Number.isFinite(Number(view.psHourFrom))
      ? formatHourMinute24h(Number(view.psHourFrom), 0)
      : '')

  const endTime =
    parseShiftValueTo24h(view.psTo, 59) ||
    (Number.isFinite(Number(view.psHourTo)) ? formatHourMinute24h(Number(view.psHourTo), 59) : '')

  return startTime && endTime ? `${startTime} - ${endTime}` : startTime || endTime
}

function extractShiftText(view: ApiPlannedPatrolShiftView): string {
  const datePrefix = formatShiftDatePrefix(view)
  const timeLabel = extractShiftTimeRange(view)

  if (datePrefix && timeLabel) return `${datePrefix} ${timeLabel}`
  if (datePrefix) return datePrefix
  return timeLabel
}

const SUMMARY_SHIFT_COLORS = ['#ffeeba', '#bee5eb']

function buildSummaryShiftColorMap(views: ApiPlannedPatrolShiftView[]) {
  const sortedViews = [...views].sort((a, b) => {
    const aStart = String(a.psFrom ?? a.psHourFrom ?? '')
    const bStart = String(b.psFrom ?? b.psHourFrom ?? '')
    const aEnd = String(a.psTo ?? a.psHourTo ?? '')
    const bEnd = String(b.psTo ?? b.psHourTo ?? '')
    const slotA = `${aStart}|${aEnd}`
    const slotB = `${bStart}|${bEnd}`
    if (slotA === slotB) return Number(a.psId ?? 0) - Number(b.psId ?? 0)
    return slotA.localeCompare(slotB)
  })

  const shiftColorMap = new Map<number, string>()
  const slotColorMap = new Map<string, string>()
  let nextColorIndex = 0

  for (const view of sortedViews) {
    const psId = Number(view.psId ?? 0)
    const slotKey = `${extractShiftTimeRange(view)}|${formatShiftDatePrefix(view)}`
    if (!slotColorMap.has(slotKey)) {
      slotColorMap.set(
        slotKey,
        SUMMARY_SHIFT_COLORS[nextColorIndex % SUMMARY_SHIFT_COLORS.length] ?? '#ffeeba',
      )
      nextColorIndex += 1
    }

    shiftColorMap.set(psId, slotColorMap.get(slotKey) ?? '#ffeeba')
  }

  return shiftColorMap
}

async function enrichReportRowShift(row: ReportRow): Promise<ReportRow> {
  if (!row.ps_id) return row

  const fallbackDateRaw = String(row.report_at || row.scan_at || row.created_at || '').trim()
  const fallbackDate = fallbackDateRaw ? new Date(fallbackDateRaw) : null

  const psDay =
    Number(row.ps_day ?? 0) ||
    (fallbackDate && Number.isFinite(fallbackDate.getTime()) ? fallbackDate.getDate() : 0)
  const psMonth =
    Number(row.ps_month ?? 0) ||
    (fallbackDate && Number.isFinite(fallbackDate.getTime()) ? fallbackDate.getMonth() + 1 : 0)
  const psYear =
    Number(row.ps_year ?? 0) ||
    (fallbackDate && Number.isFinite(fallbackDate.getTime()) ? fallbackDate.getFullYear() : 0)

  if (!psDay || !psMonth || !psYear) return row

  try {
    const res = await http.post(endpoints.patrolShiftView.getList, {
      psDay,
      psMonth,
      psYear,
    })

    const payload = ensureSuccess<ApiPlannedPatrolShiftView[] | ApiPlannedPatrolShiftView>(
      res.data,
    ).data
    const views = asArray(payload)

    const matchedById = views.find((x) => Number(x.psId ?? 0) === Number(row.ps_id))
    const matched =
      matchedById ??
      views.find(
        (x) =>
          Number(x.routeId ?? 0) === Number(row.route_id) &&
          String(x.routeName ?? '').trim() === String(row.route_name ?? '').trim(),
      )

    if (!matched) return row

    return {
      ...row,
      shift_text: extractShiftText(matched),
    }
  } catch {
    return row
  }
}

function normalizeView(v: ApiPointReportView): ReportRow {
  const noteGroups = normalizeNoteGroups(v).filter(
    (group) => group.report_images.length > 0 || !!group.pri_image_note.trim(),
  )
  const flatImages = flattenNoteGroups(noteGroups)

  const areaCode = String(v.areaCode ?? '')
  const areaName = String(v.areaName ?? '')
  const cpCode = String(v.cpCode ?? '')
  const cpName = String(v.cpName ?? '')
  const cpDesc = String(v.cpDescription ?? '')

  const reportName = String(v.reportName ?? '')
  const reportBy = String(v.reportBy ?? '')
  const note = String(v.prNote ?? '')
  const groupNotes = noteGroups.map((group) => group.pri_image_note).filter(Boolean)

  const routeName = String(v.routeName ?? '')

  const q = [
    areaCode,
    areaName,
    routeName,
    cpCode,
    cpName,
    cpDesc,
    reportName,
    reportBy,
    note,
    ...groupNotes,
  ]
    .join(' ')
    .toLowerCase()

  const scanAt = String(v.scanAt ?? v.reportAt ?? v.updatedAt ?? nowIso())
  const reportAt = String(v.reportAt ?? v.scanAt ?? v.updatedAt ?? nowIso())
  const createdAt = String(v.updatedAt ?? v.reportAt ?? v.scanAt ?? nowIso())

  const actualSecond = Number(v.realitySecond ?? 0)
  const planSecond = Number(v.planSecond ?? 0)

  const realityHours = Number(v.realityHours ?? 0)
  const realityMinutes = Number(v.realityMinutes ?? 0)
  const realitySeconds = Number(v.realitySeconds ?? 0)

  const planHours = Number(v.planHours ?? 0)
  const planMinutes = Number(v.planMinutes ?? 0)
  const planSeconds = Number(v.planSeconds ?? 0)

  const timeProblem = Boolean(v.timeProblem)
  const shiftProblem = Boolean(v.shiftProblem)

  const realityTimeStr = formatHms(realityHours, realityMinutes, realitySeconds)
  const planTimeStr = formatHms(planHours, planMinutes, planSeconds)
  return {
    pr_id: Number(v.prId ?? 0),
    pr_status: Number(v.prStatus ?? 0),
    pr_has_problem: Boolean(v.prHasProblem),
    pr_note: note,

    cp_id: Number(v.cpId ?? 0),
    cp_code: cpCode,
    cp_name: cpName,
    cp_description: cpDesc,

    area_id: Number(v.areaId ?? 0),
    area_code: areaCode,
    area_name: areaName,

    scan_at: scanAt,
    report_at: reportAt,
    created_at: createdAt,
    created_by: reportBy,
    created_name: reportName,
    report_name: reportName,
    updated_at: String(v.updatedAt ?? v.reportAt ?? v.scanAt ?? nowIso()),
    updated_by: String(v.updatedBy ?? reportBy),
    updated_name: String(v.updatedName ?? reportName),

    pr_second: actualSecond,
    route_id: Number(v.routeId ?? 0),
    route_name: routeName,
    shift_text: String(v.rpShiftStr ?? v.psShift ?? '').trim(),
    rd_id: Number(v.rdId ?? 0),
    rd_second: planSecond,

    plan_second: planSecond,
    ps_id: Number(v.psId ?? 0),
    ps_day: Number(v.psDay ?? 0),
    ps_month: Number(v.psMonth ?? 0),
    ps_year: Number(v.psYear ?? 0),
    ps_hour_from: Number(v.psHourFrom ?? 0),
    ps_hour_to: Number(v.psHourTo ?? 0),

    reality_hours: realityHours,
    reality_minutes: realityMinutes,
    reality_seconds: realitySeconds,
    plan_hours: planHours,
    plan_minutes: planMinutes,
    plan_seconds: planSeconds,

    reality_time_str: realityTimeStr,
    plan_time_str: planTimeStr,
    time_problem: timeProblem,
    shift_problem: shiftProblem,

    report_images: flatImages,
    note_groups: noteGroups,
    image_count: flatImages.length,

    _q: q,
  }
}

function toApiDateTimeZ(value: Date) {
  const y = value.getFullYear()
  const m = String(value.getMonth() + 1).padStart(2, '0')
  const d = String(value.getDate()).padStart(2, '0')
  const hh = String(value.getHours()).padStart(2, '0')
  const mm = String(value.getMinutes()).padStart(2, '0')
  const ss = String(value.getSeconds()).padStart(2, '0')
  const ms = String(value.getMilliseconds()).padStart(3, '0')

  return `${y}-${m}-${d}T${hh}:${mm}:${ss}.${ms}Z`
}

type FetchReportRowsParams = ApiPageParams & {
  reportAtFrom?: Date | null
  reportAtTo?: Date | null
  prStatus?: number | null
  prHasProblem?: boolean | null
  areaId?: number | null
  areaName?: string | null
  routeId?: number | null
  cpId?: number | null
  cpName?: string | null
  reportBy?: string | null
  reportName?: string | null
}

export async function fetchReportRows(
  params: FetchReportRowsParams = {},
): Promise<ApiPagedResult<ReportRow>> {
  const body: Record<string, any> = {}
  appendPageParams(body, params)

  if (params.reportAtFrom instanceof Date && Number.isFinite(params.reportAtFrom.getTime())) {
    body.reportAtFrom = toApiDateTimeZ(params.reportAtFrom)
  }

  if (params.reportAtTo instanceof Date && Number.isFinite(params.reportAtTo.getTime())) {
    body.reportAtTo = toApiDateTimeZ(params.reportAtTo)
  }

  if (params.prStatus != null && Number.isFinite(Number(params.prStatus))) {
    body.prStatus = Number(params.prStatus)
    body.prHasProblem = true
  } else if (typeof params.prHasProblem === 'boolean') {
    body.prHasProblem = params.prHasProblem
  }

  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }

  const areaName = String(params.areaName ?? '').trim()
  if (areaName) body.areaName = areaName

  if (params.routeId != null && Number.isFinite(Number(params.routeId))) {
    body.routeId = Number(params.routeId)
  }

  if (params.cpId != null && Number.isFinite(Number(params.cpId))) {
    body.cpId = Number(params.cpId)
  }

  const cpName = String(params.cpName ?? '').trim()
  if (cpName) body.cpName = cpName

  const reportBy = String(params.reportBy ?? '').trim()
  if (reportBy) body.reportBy = reportBy

  const reportName = String(params.reportName ?? '').trim()
  if (reportName) body.reportName = reportName

  const res = await http.post(endpoints.pointReportView.getList, body)
  const payload = ensureSuccess<
    ApiQueryResultData<ApiPointReportView> | ApiPointReportView[] | ApiPointReportView
  >(res.data).data
  const paged = normalizePagedData<ApiPointReportView>(payload)

  return {
    ...paged,
    items: paged.items.map(normalizeView),
  }
}

export async function fetchReportRowsForExport(
  params: Omit<FetchReportRowsParams, 'page' | 'pageSize'> = {},
): Promise<ReportRow[]> {
  const body: Record<string, any> = {}

  if (params.reportAtFrom instanceof Date && Number.isFinite(params.reportAtFrom.getTime())) {
    body.reportAtFrom = toApiDateTimeZ(params.reportAtFrom)
  }

  if (params.reportAtTo instanceof Date && Number.isFinite(params.reportAtTo.getTime())) {
    body.reportAtTo = toApiDateTimeZ(params.reportAtTo)
  }

  if (params.prStatus != null && Number.isFinite(Number(params.prStatus))) {
    body.prStatus = Number(params.prStatus)
    body.prHasProblem = true
  } else if (typeof params.prHasProblem === 'boolean') {
    body.prHasProblem = params.prHasProblem
  }

  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }

  const areaName = String(params.areaName ?? '').trim()
  if (areaName) body.areaName = areaName

  if (params.routeId != null && Number.isFinite(Number(params.routeId))) {
    body.routeId = Number(params.routeId)
  }

  if (params.cpId != null && Number.isFinite(Number(params.cpId))) {
    body.cpId = Number(params.cpId)
  }

  const cpName = String(params.cpName ?? '').trim()
  if (cpName) body.cpName = cpName

  const reportBy = String(params.reportBy ?? '').trim()
  if (reportBy) body.reportBy = reportBy

  const reportName = String(params.reportName ?? '').trim()
  if (reportName) body.reportName = reportName

  // Export uses the non-paginated endpoint and preserves the backend response order.
  const res = await http.post(endpoints.pointReportView.getAll, body)
  const payload = ensureSuccess<
    ApiQueryResultData<ApiPointReportView> | ApiPointReportView[] | ApiPointReportView
  >(res.data).data

  return normalizePagedData<ApiPointReportView>(payload).items.map(normalizeView)
}

export async function fetchReportRowById(pr_id: number): Promise<ReportRow | null> {
  try {
    const res = await http.get(endpoints.pointReportView.getOne(pr_id))
    const payload = ensureSuccess<ApiPointReportView>(res.data).data
    if (!payload) return null

    return normalizeView(payload)
  } catch {
    return null
  }
}

export async function fetchReportImagesByReportId(pr_id: number): Promise<ReportImage[]> {
  try {
    const res = await http.get(endpoints.pointReportImage.getListByReportId(pr_id))
    const imgs = ensureSuccess<ApiReportImage[]>(res.data).data ?? []
    return imgs.map((img, idx) => normalizeFlatImage(img, idx)).filter((x) => !!x.pri_image)
  } catch (e) {
    const err = e as AxiosError<any>
    const msg = String(err?.response?.data?.message ?? '')
    if (msg) throw new Error(msg)
    throw e
  }
}

type ChangeReportStatusPayload = {
  pr_id: number
  pr_status: number
  updated_by: string
}

export async function changeReportStatus(payload: ChangeReportStatusPayload): Promise<void> {
  const actor = String(payload.updated_by ?? '').trim()

  const body = {
    prStatus: Number(payload.pr_status ?? 0),
    updateBy: actor,
  }

  try {
    const res = await http.patch(endpoints.pointReport.changeStatus(payload.pr_id), body)
    ensureSuccess<unknown>(res.data)
  } catch (e) {
    const err = e as AxiosError<any>
    const msg = String(err?.response?.data?.message ?? '')
    if (msg) throw new Error(msg)
    throw e
  }
}

export async function fetchReportAreaOptions(): Promise<{ label: string; value: number }[]> {
  const res = await http.post(endpoints.area.getBaseList, {})
  const list = ensureSuccess<ApiAreaBase[] | ApiAreaBase>(res.data).data
  const items = asArray(list)

  return items
    .map((area) => {
      const value = Number(area?.areaId ?? 0)
      const areaCode = String(area?.areaCode ?? '').trim()
      const areaName = String(area?.areaName ?? '').trim()
      const label = areaCode && areaName ? `${areaName}` : areaName || areaCode || String(value)
      return { label, value }
    })
    .filter((x) => x.value > 0)
    .sort((a, b) => a.label.localeCompare(b.label))
}

export async function fetchCtpatAreaOptions(): Promise<{ label: string; value: string }[]> {
  const res = await http.post(endpoints.area.getBaseList, {})
  const list = ensureSuccess<ApiAreaBase[] | ApiAreaBase>(res.data).data
  const items = asArray(list)
  const seen = new Set<string>()

  return items
    .map((area) => {
      const value = String(area?.areaName ?? '').trim()
      return { label: value, value }
    })
    .filter((x) => {
      if (!x.value || seen.has(x.value)) return false
      seen.add(x.value)
      return true
    })
    .sort((a, b) => a.label.localeCompare(b.label))
}

async function fetchColumnFilterAreaOptions(): Promise<
  { label: string; value: string; areaId?: number }[]
> {
  const res = await http.post(endpoints.area.getList, {})
  const payload = ensureSuccess<
    ApiQueryResultData<ApiAreaBase> | ApiAreaBase[] | ApiAreaBase
  >(res.data).data
  const items = normalizePagedData<ApiAreaBase>(payload).items
  const seen = new Set<string>()

  return items
    .map((area) => {
      const areaId = Number(area?.areaId ?? area?.id ?? 0)
      const areaCode = String(area?.areaCode ?? area?.code ?? '').trim()
      const areaName = String(area?.areaName ?? area?.name ?? '').trim()
      const value = areaName || areaCode || (areaId > 0 ? String(areaId) : '')
      return {
        label: value,
        value,
        areaId: areaId > 0 ? areaId : undefined,
      }
    })
    .filter((option) => {
      if (!option.value || seen.has(option.value)) return false
      seen.add(option.value)
      return true
    })
    .sort((a, b) => a.label.localeCompare(b.label))
}

export async function fetchReportRouteFilterOptions(): Promise<{
  areaOptions: { label: string; value: number }[]
  routeOptions: {
    label: string
    value: string
    areaId: number
    routeId?: number
    searchText?: string
  }[]
}> {
  const areaOptionsRaw = await fetchColumnFilterAreaOptions()
  const areaNameById = new Map(
    areaOptionsRaw
      .filter((option) => Number(option.areaId ?? 0) > 0)
      .map((option) => [Number(option.areaId), option.label]),
  )

  const res = await http.post(endpoints.route.getList, {})
  const payload = ensureSuccess<
    ApiQueryResultData<ApiRouteFilterView> | ApiRouteFilterView[] | ApiRouteFilterView
  >(res.data).data
  const items = normalizePagedData<ApiRouteFilterView>(payload).items

  const routeSeen = new Set<string>()
  const routeOptions: {
    label: string
    value: string
    areaId: number
    routeId?: number
    searchText?: string
  }[] = []

  for (const route of items) {
    const areaId = Number(route?.areaId ?? 0)
    const routeId = Number(route?.routeId ?? route?.id ?? 0)
    const routeName = String(route?.routeName ?? route?.name ?? route?.routeCode ?? route?.code ?? '').trim()
    if (!routeName) continue

    const routeKey = `${areaId}::${routeName}`
    if (routeSeen.has(routeKey)) continue
    routeSeen.add(routeKey)

    routeOptions.push({
      label: routeName,
      value: routeName,
      areaId,
      routeId: routeId > 0 ? routeId : undefined,
      searchText: routeName.toLowerCase(),
    })
  }

  return {
    areaOptions: areaOptionsRaw
      .filter((option) => Number(option.areaId ?? 0) > 0)
      .map((option) => ({
        label: option.label,
        value: Number(option.areaId),
      })),
    routeOptions: routeOptions
      .map((option) => ({
        ...option,
        label: option.label || areaNameById.get(option.areaId) || option.value,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  }
}

export async function fetchPointReportRouteFilterOptions(
  areaName: string | null = null,
): Promise<{
  areaOptions: { label: string; value: string; areaId?: number }[]
  routeOptions: {
    label: string
    value: string
    areaName: string
    routeId?: number
    areaId?: number
    searchText?: string
  }[]
}> {
  const routeFilters = await fetchCtpatRouteFilterOptions(areaName)
  return {
    areaOptions: routeFilters.areaOptions,
    routeOptions: routeFilters.routeOptions,
  }
}

export async function fetchCtpatRouteFilterOptions(
  areaName: string | null = null,
): Promise<{
  areaOptions: { label: string; value: string; areaId?: number }[]
  routeOptions: {
    label: string
    value: string
    areaName: string
    routeId?: number
    areaId?: number
    searchText?: string
  }[]
}> {
  // Route column filters always refresh Area + Route from unpaged /getlist endpoints.
  const areaOptions = await fetchColumnFilterAreaOptions()
  const selectedArea = areaOptions.find((option) => option.value === String(areaName ?? '').trim())
  const routeBody: Record<string, any> = {}
  if (selectedArea?.areaId != null) routeBody.areaId = selectedArea.areaId

  const res = await http.post(endpoints.route.getList, routeBody)
  const payload = ensureSuccess<
    ApiQueryResultData<ApiRouteFilterView> | ApiRouteFilterView[] | ApiRouteFilterView
  >(res.data).data
  const items = normalizePagedData<ApiRouteFilterView>(payload).items

  const areaNameById = new Map(
    areaOptions
      .filter((option) => Number(option.areaId ?? 0) > 0)
      .map((option) => [Number(option.areaId), option.value]),
  )
  const routeSeen = new Set<string>()
  const routeOptions: {
    label: string
    value: string
    areaName: string
    routeId?: number
    areaId?: number
    searchText?: string
  }[] = []

  for (const route of items) {
    const areaId = Number(route?.areaId ?? 0)
    const resolvedAreaName =
      String(route?.areaName ?? '').trim() || areaNameById.get(areaId) || ''
    const routeId = Number(route?.routeId ?? route?.id ?? 0)
    const routeName = String(route?.routeName ?? route?.name ?? route?.routeCode ?? route?.code ?? '').trim()
    if (!routeName) continue

    const routeKey = `${resolvedAreaName}::${routeName}`
    if (routeSeen.has(routeKey)) continue
    routeSeen.add(routeKey)

    routeOptions.push({
      label: routeName,
      value: routeName,
      areaName: resolvedAreaName,
      routeId: routeId > 0 ? routeId : undefined,
      areaId: areaId > 0 ? areaId : undefined,
      searchText: routeName.toLowerCase(),
    })
  }

  return {
    areaOptions,
    routeOptions: routeOptions.sort((a, b) => a.label.localeCompare(b.label)),
  }
}

function normalizeUserFilterOptions(
  items: ApiUserViewOption[],
): { label: string; value: string; userId?: string; searchText?: string }[] {
  const seen = new Set<string>()

  return items
    .filter(
      (user) =>
        !Boolean(user?.userRoleIsAdmin ?? user?.roleIsAdmin ?? user?.isAdmin ?? false),
    )
    .map((user) => {
      const userId = String(user?.userId ?? user?.id ?? '').trim()
      const userName = String(user?.userName ?? user?.name ?? '').trim()
      const userCode = String(user?.userCode ?? user?.code ?? '').trim()
      return {
        label: userName || userCode,
        value: userId || userName || userCode,
        userId: userId || undefined,
        searchText: String(
          [userName, userCode, user?.userKeyword].filter(Boolean).join(' '),
        )
          .toLowerCase()
          .trim(),
      }
    })
    .filter((option) => {
      if (!option.label || !option.value || seen.has(option.value)) return false
      seen.add(option.value)
      return true
    })
    .sort((a, b) => a.label.localeCompare(b.label))
}

export async function fetchReportGuardOptions(): Promise<
  { label: string; value: string; userId?: string; searchText?: string }[]
> {
  const res = await http.post(endpoints.user.getList, {})
  const payload = ensureSuccess<
    ApiQueryResultData<ApiUserViewOption> | ApiUserViewOption[] | ApiUserViewOption
  >(res.data).data
  return normalizeUserFilterOptions(normalizePagedData<ApiUserViewOption>(payload).items)
}

export async function fetchPatrolDetailGuardOptions(): Promise<
  { label: string; value: string; userId?: string; searchText?: string }[]
> {
  const res = await http.post(endpoints.user.getList, {})
  const payload = ensureSuccess<
    ApiQueryResultData<ApiUserViewOption> | ApiUserViewOption[] | ApiUserViewOption
  >(res.data).data
  return normalizeUserFilterOptions(normalizePagedData<ApiUserViewOption>(payload).items)
}

export async function fetchPatrolDetailCheckpointOptions(
  params: { areaId?: number | null; roleIds?: number[] | null } = {},
): Promise<{ label: string; value: string; cpId?: number; searchText?: string }[]> {
  const body: Record<string, any> = {}

  // Checkpoint filter requests stay unpaged. Add active Area/Role context only when present.
  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }
  if (Array.isArray(params.roleIds) && params.roleIds.length > 0) {
    body.roleIdStr = params.roleIds.map((roleId) => String(roleId)).join(',')
  }

  const res = await http.post(endpoints.checkPoint.getList, body)
  const payload = ensureSuccess<
    | ApiQueryResultData<ApiCheckpointViewOption>
    | ApiCheckpointViewOption[]
    | ApiCheckpointViewOption
  >(res.data).data
  const items = normalizePagedData<ApiCheckpointViewOption>(payload).items
  const seen = new Set<string>()

  return items
    .filter((cp) => {
      const roleIds = parseRoleIds(cp?.roleIdStr)
      return roleIds.length === 0 || roleIds.includes(SECURITY_ROLE_ID)
    })
    .map((cp) => {
      const cpId = Number(cp?.cpId ?? cp?.id ?? 0)
      const cpName = String(cp?.cpName ?? cp?.name ?? '').trim()
      const cpCode = String(cp?.cpCode ?? cp?.code ?? '').trim()
      const value = cpName || cpCode
      return {
        label: value,
        value,
        cpId: cpId > 0 ? cpId : undefined,
        searchText: String([cpName, cpCode, cp?.cpKeyword].filter(Boolean).join(' '))
          .toLowerCase()
          .trim(),
      }
    })
    .filter((option) => {
      if (!option.value || seen.has(option.value)) return false
      seen.add(option.value)
      return true
    })
    .sort((a, b) => a.label.localeCompare(b.label))
}

function normalizeCtpatView(v: ApiCtpatReportView): CtpatReportRow {
  const areaName = String(v.areaName ?? '')
  const checkPointName = String(v.checkPointName ?? '')
  const routeName = String(v.routeName ?? '')
  const reportName = String(v.reportName ?? '')
  const startAt = String(v.startAt ?? '')
  const endAt = String(v.endAt ?? '')
  const scanAt = String(v.scanAt ?? '')
  const cpPriority = Number(v.cpPriority ?? 0)

  const q = [
    areaName,
    checkPointName,
    routeName,
    reportName,
    startAt,
    endAt,
    scanAt,
    String(cpPriority),
  ]
    .join(' ')
    .toLowerCase()

  return {
    pr_id: Number(v.prId ?? 0),
    area_name: areaName,
    check_point_name: checkPointName,
    cp_priority: cpPriority,
    start_at: startAt,
    end_at: endAt,
    scan_at: scanAt,
    report_name: reportName,
    route_id: Number(v.routeId ?? 0),
    route_name: routeName,
    _q: q,
  }
}

export async function fetchCtpatReportRows(
  params: FetchCtpatReportRowsParams = {},
): Promise<ApiPagedResult<CtpatReportRow>> {
  const body: Record<string, any> = {}
  appendPageParams(body, params)

  if (params.reportAtFrom instanceof Date && Number.isFinite(params.reportAtFrom.getTime())) {
    body.reportAtFrom = toApiDateTimeZ(params.reportAtFrom)
  }

  if (params.reportAtTo instanceof Date && Number.isFinite(params.reportAtTo.getTime())) {
    body.reportAtTo = toApiDateTimeZ(params.reportAtTo)
  }

  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }

  const areaName = String(params.areaName ?? '').trim()
  if (areaName) body.areaName = areaName

  if (params.routeId != null && Number.isFinite(Number(params.routeId))) {
    body.routeId = Number(params.routeId)
  }

  const routeName = String(params.routeName ?? '').trim()
  if (routeName) body.routeName = routeName

  const res = await http.post(endpoints.report.ctpatReport, body)
  const payload = ensureSuccess<
    ApiQueryResultData<ApiCtpatReportView> | ApiCtpatReportView[] | ApiCtpatReportView
  >(res.data).data
  const paged = normalizePagedData<ApiCtpatReportView>(payload)
  return {
    ...paged,
    items: paged.items.map(normalizeCtpatView),
  }
}

const PATROL_SHIFT_COLORS = ['#ffeeba', '#bee5eb']

function getMinutesFromDateTime(value: unknown): number | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null

  const timeMatch = raw.match(/(?:T|\s)(\d{1,2}):(\d{2})/)
  if (timeMatch) {
    const hour = Number(timeMatch[1] ?? 0)
    const minute = Number(timeMatch[2] ?? 0)
    if (Number.isFinite(hour) && Number.isFinite(minute)) {
      return (((Math.trunc(hour) % 24) + 24) % 24) * 60 + Math.max(0, Math.min(59, minute))
    }
  }

  const plainTimeMatch = raw.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?$/)
  if (plainTimeMatch) {
    const hour = Number(plainTimeMatch[1] ?? 0)
    const minuteRaw = plainTimeMatch[2]
    const minute = minuteRaw == null || minuteRaw === '' ? 0 : Number(minuteRaw)
    if (Number.isFinite(hour) && Number.isFinite(minute)) {
      return (((Math.trunc(hour) % 24) + 24) % 24) * 60 + Math.max(0, Math.min(59, minute))
    }
  }

  const parsed = new Date(raw)
  if (Number.isFinite(parsed.getTime())) {
    return parsed.getHours() * 60 + parsed.getMinutes()
  }

  return null
}

function resolveShiftColorIndexFromHours(hourFrom: number, hourTo?: number) {
  const startHour = ((Math.trunc(hourFrom) % 24) + 24) % 24

  if (hourTo != null && Number.isFinite(hourTo)) {
    const endHour = ((Math.trunc(hourTo) % 24) + 24) % 24
    const durationHours = ((endHour - startHour + 24) % 24) + 1
    return Math.floor(startHour / Math.max(1, durationHours))
  }

  return startHour
}

function resolveShiftColorIndexFromDateTime(startTime: string, finishTime: string) {
  const startMinutes = getMinutesFromDateTime(startTime)
  if (startMinutes == null) return 0

  const finishMinutes = getMinutesFromDateTime(finishTime)
  if (finishMinutes == null) return Math.floor(startMinutes / 60)

  const durationMinutes = ((finishMinutes - startMinutes + 1440) % 1440) + 1
  if (durationMinutes <= 0) return Math.floor(startMinutes / 60)

  return Math.floor(startMinutes / Math.max(1, durationMinutes))
}

function getDateTimeHourIndex(value: unknown): number | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null

  const parsed = new Date(raw)
  if (Number.isFinite(parsed.getTime())) {
    return Math.floor(parsed.getTime() / 3600000)
  }

  const minutes = getMinutesFromDateTime(raw)
  if (minutes == null) return null

  return Math.floor(minutes / 60)
}

function getPointReportShiftHourIndex(view: ApiPointReportView): number | null {
  const reportTimeFromIndex = getDateTimeHourIndex(view.reportTimeFrom)
  if (reportTimeFromIndex != null) return reportTimeFromIndex

  const psYear = Number(view.psYear ?? 0)
  const psMonth = Number(view.psMonth ?? 0)
  const psDay = Number(view.psDay ?? 0)
  const psHourFrom = Number(view.psHourFrom ?? NaN)

  if (
    Number.isFinite(psYear) &&
    Number.isFinite(psMonth) &&
    Number.isFinite(psDay) &&
    Number.isFinite(psHourFrom) &&
    psYear > 0 &&
    psMonth > 0 &&
    psDay > 0
  ) {
    const start = new Date(psYear, psMonth - 1, psDay, Math.trunc(psHourFrom), 0, 0, 0)
    if (Number.isFinite(start.getTime())) {
      return Math.floor(start.getTime() / 3600000)
    }
  }

  if (Number.isFinite(psHourFrom)) {
    return ((Math.trunc(psHourFrom) % 24) + 24) % 24
  }

  return null
}

function hashStringToNumber(value: string) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0
  }

  return Math.abs(hash)
}

const pointReportShiftColorMap = new Map<string, string>()

function getPatrolShiftColorByIndex(index: number) {
  return PATROL_SHIFT_COLORS[Math.abs(index) % PATROL_SHIFT_COLORS.length] ?? '#ffeeba'
}

function getNextPatrolShiftColor(currentColor: string) {
  const currentIndex = PATROL_SHIFT_COLORS.indexOf(currentColor)
  if (currentIndex < 0) return getPatrolShiftColorByIndex(0)

  return getPatrolShiftColorByIndex(currentIndex + 1)
}

function resolvePointReportShiftColor(view: ApiPointReportView) {
  const shiftKey = buildPointReportShiftKey(view)
  const mappedColor = pointReportShiftColorMap.get(shiftKey)
  if (mappedColor) return mappedColor

  const hourIndex = getPointReportShiftHourIndex(view)
  if (hourIndex != null) return getPatrolShiftColorByIndex(hourIndex)

  const colorIndex = hashStringToNumber(shiftKey)
  if (colorIndex > 0) return getPatrolShiftColorByIndex(colorIndex)

  const psId = Number(view.psId ?? 0)
  if (psId > 0) return getPatrolShiftColorByIndex(psId)

  return getPatrolShiftColorByIndex(0)
}

function applySequentialPointReportShiftColors<
  T extends { shift_key: string; shift_color: string },
>(rows: T[]): T[] {
  let previousShiftKey = ''
  let previousShiftColor = ''

  return rows.map((row) => {
    const shiftKey = String(row.shift_key ?? '').trim()
    const mappedColor = shiftKey ? pointReportShiftColorMap.get(shiftKey) : ''
    let shiftColor = mappedColor || row.shift_color || getPatrolShiftColorByIndex(0)

    if (previousShiftKey && shiftKey && shiftKey !== previousShiftKey) {
      if (!mappedColor || mappedColor === previousShiftColor) {
        shiftColor = getNextPatrolShiftColor(previousShiftColor)
      }
    }

    if (shiftKey) pointReportShiftColorMap.set(shiftKey, shiftColor)
    previousShiftKey = shiftKey
    previousShiftColor = shiftColor

    if (row.shift_color === shiftColor) return row
    return {
      ...row,
      shift_color: shiftColor,
    }
  })
}

function buildPointReportShiftKey(view: ApiPointReportView) {
  const startTime = String(view.reportTimeFrom ?? '').trim()
  const finishTime = String(view.reportTimeTo ?? '').trim()

  if (startTime || finishTime) {
    return `time:${startTime}|${finishTime}`
  }

  const psYear = Number(view.psYear ?? 0)
  const psMonth = Number(view.psMonth ?? 0)
  const psDay = Number(view.psDay ?? 0)
  const psHourFrom = Number(view.psHourFrom ?? NaN)
  const psHourTo = Number(view.psHourTo ?? NaN)

  if (
    Number.isFinite(psYear) &&
    Number.isFinite(psMonth) &&
    Number.isFinite(psDay) &&
    Number.isFinite(psHourFrom) &&
    psYear > 0 &&
    psMonth > 0 &&
    psDay > 0
  ) {
    return `time:${psYear}-${psMonth}-${psDay}|${Math.trunc(psHourFrom)}-${
      Number.isFinite(psHourTo) ? Math.trunc(psHourTo) : ''
    }`
  }

  const psId = Number(view.psId ?? 0)
  if (psId > 0) return `ps:${psId}`

  const routeId = Number(view.routeId ?? 0)
  const reportName = String(view.reportName ?? '').trim()

  return `fallback:${routeId}|${reportName}`
}

function normalizePatrolDetailRow(view: ApiPointReportView, index = 0): PatrolDetailReportRow {
  const psId = Number(view.psId ?? 0)
  const routeId = Number(view.routeId ?? 0)
  const routeCode = String(view.routeCode ?? '')
  const routeName = String(view.routeName ?? '')
  const areaId = Number(view.areaId ?? 0)
  const areaName = String(view.areaName ?? '')
  const checkPointName = String(view.cpName ?? '')
  const startTime = String(view.reportTimeFrom ?? '')
  const finishTime = String(view.reportTimeTo ?? '')
  const patrolTime = String(view.reportAt ?? view.scanAt ?? '')
  const reportName = String(view.reportName ?? '')
  const prId = Number(view.prId ?? 0)
  const prStatus = Number(view.prStatus ?? 0)
  const prHasProblem = Boolean(view.prHasProblem)
  const pointTimeProblem = Boolean(view.timeProblem)
  const shiftKey = buildPointReportShiftKey(view)
  const shiftColor = resolvePointReportShiftColor(view)

  const q = [
    routeCode,
    routeName,
    checkPointName,
    reportName,
    startTime,
    finishTime,
    patrolTime,
    String(areaId),
    areaName,
  ]
    .join(' ')
    .toLowerCase()

  return {
    row_id: prId > 0 ? `pr-${prId}` : `${psId}-${routeId}-${checkPointName}-${patrolTime}-${index}`,
    ps_id: psId,
    area_id: areaId,
    area_name: areaName,
    route_id: routeId,
    route_code: routeCode,
    route_name: routeName,
    check_point_name: checkPointName,
    start_time: startTime,
    finish_time: finishTime,
    patrol_time: patrolTime,
    report_name: reportName,
    pr_id: prId,
    pr_status: prStatus,
    pr_has_problem: prHasProblem,
    point_time_problem: pointTimeProblem,
    shift_key: shiftKey,
    shift_color: shiftColor,
    event_zh: '',
    event_vi: '',
    _q: q,
  }
}

function normalizeGpsLogRow(view: ApiPointReportView, index = 0): GpsLogRow {
  const base = normalizePatrolDetailRow(view, index)
  const latitudeRaw = Number(view.rpLat ?? view.prLat ?? NaN)
  const longitudeRaw = Number(view.rpLng ?? view.rpLong ?? view.prLong ?? NaN)
  const latitude = Number.isFinite(latitudeRaw) ? latitudeRaw : null
  const longitude = Number.isFinite(longitudeRaw) ? longitudeRaw : null

  const q = [
    base._q,
    latitude == null ? '' : String(latitude),
    longitude == null ? '' : String(longitude),
  ]
    .join(' ')
    .toLowerCase()

  return {
    ...base,
    latitude,
    longitude,
    _q: q,
  }
}

function isFiniteDate(value: unknown): value is Date {
  return value instanceof Date && Number.isFinite(value.getTime())
}

function buildPatrolDetailReportDayBody(date: Date) {
  return {
    psDay: date.getDate(),
    psMonth: date.getMonth() + 1,
    psYear: date.getFullYear(),
  }
}

function normalizeDateRange(dateFrom?: Date | null, dateTo?: Date | null) {
  if (!isFiniteDate(dateFrom) || !isFiniteDate(dateTo)) return null

  const from = new Date(dateFrom)
  const to = new Date(dateTo)

  if (from.getTime() > to.getTime()) {
    const tmp = new Date(from)
    from.setTime(to.getTime())
    to.setTime(tmp.getTime())
  }

  return { from, to }
}

function buildPatrolRangeBody(dateFrom?: Date | null, dateTo?: Date | null) {
  const range = normalizeDateRange(dateFrom, dateTo)
  if (!range) return {}

  return {
    psStartAtFrom: toApiDateTimeZ(range.from),
    psEndAtTo: toApiDateTimeZ(range.to),
  }
}

function buildPatrolDetailReportRequestBody(dateFrom?: Date | null, dateTo?: Date | null) {
  return buildPatrolRangeBody(dateFrom, dateTo)
}

function dedupePatrolShiftReportViews(views: ApiPatrolShiftReportView[]) {
  const map = new Map<string, ApiPatrolShiftReportView>()

  for (const view of views) {
    const psId = Number(view.psId ?? 0)
    const routeId = Number(view.routeId ?? 0)
    const startTime = String(view.reportTimeFrom ?? '').trim()
    const finishTime = String(view.reportTimeTo ?? '').trim()
    const reportName = String(view.reportName ?? '').trim()
    const key = psId > 0 ? `ps:${psId}` : `${routeId}|${startTime}|${finishTime}|${reportName}`

    if (!map.has(key)) {
      map.set(key, view)
    }
  }

  return [...map.values()]
}

async function fetchPatrolShiftReportViewsByDay(date: Date) {
  const res = await http.post(
    endpoints.report.patrolDetailReport,
    buildPatrolDetailReportDayBody(date),
  )
  const payload = ensureSuccess<
    | ApiQueryResultData<ApiPatrolShiftReportView>
    | ApiPatrolShiftReportView[]
    | ApiPatrolShiftReportView
  >(res.data).data
  return normalizePagedData<ApiPatrolShiftReportView>(payload).items
}

type FetchPatrolShiftReportRowsParams = ApiPageParams & {
  areaId?: number | null
  areaName?: string | null
  routeId?: number | null
  cpId?: number | null
  cpName?: string | null
  reportBy?: string | null
}

function buildPointReportPatrolRowsRequestBody(
  dateFrom?: Date | null,
  dateTo?: Date | null,
  params: FetchPatrolShiftReportRowsParams = {},
) {
  const body: Record<string, any> = {}
  appendPageParams(body, params)

  const range = normalizeDateRange(dateFrom, dateTo)
  if (range) {
    body.reportAtFrom = toApiDateTimeZ(range.from)
    body.reportAtTo = toApiDateTimeZ(range.to)
  }

  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }

  const areaName = String(params.areaName ?? '').trim()
  if (areaName) body.areaName = areaName

  if (params.routeId != null && Number.isFinite(Number(params.routeId))) {
    body.routeId = Number(params.routeId)
  }

  if (params.cpId != null && Number.isFinite(Number(params.cpId))) {
    body.cpId = Number(params.cpId)
  }

  const cpName = String(params.cpName ?? '').trim()
  if (cpName) body.cpName = cpName

  const reportBy = String(params.reportBy ?? '').trim()
  if (reportBy) body.reportBy = reportBy

  return body
}

async function fetchPatrolPointReportViewPage(
  dateFrom?: Date | null,
  dateTo?: Date | null,
  params: FetchPatrolShiftReportRowsParams = {},
): Promise<ApiPagedResult<ApiPointReportView>> {
  const body = buildPointReportPatrolRowsRequestBody(dateFrom, dateTo, params)
  const res = await http.post(endpoints.pointReportView.getList, body)
  const payload = ensureSuccess<
    ApiQueryResultData<ApiPointReportView> | ApiPointReportView[] | ApiPointReportView
  >(res.data).data

  return normalizePagedData<ApiPointReportView>(payload)
}

export async function fetchPatrolDetailReportRows(
  dateFrom?: Date | null,
  dateTo?: Date | null,
  params: FetchPatrolShiftReportRowsParams = {},
): Promise<ApiPagedResult<PatrolDetailReportRow>> {
  const paged = await fetchPatrolPointReportViewPage(dateFrom, dateTo, params)

  const rows = applySequentialPointReportShiftColors(
    paged.items.map((item, index) => normalizePatrolDetailRow(item, index)),
  )

  return {
    ...paged,
    items: rows,
  }
}

export async function fetchGpsLogRows(
  dateFrom?: Date | null,
  dateTo?: Date | null,
  params: FetchPatrolShiftReportRowsParams = {},
): Promise<ApiPagedResult<GpsLogRow>> {
  const paged = await fetchPatrolPointReportViewPage(dateFrom, dateTo, params)

  const rows = applySequentialPointReportShiftColors(
    paged.items.map((item, index) => normalizeGpsLogRow(item, index)),
  )

  return {
    ...paged,
    items: rows,
  }
}

function normalizeIncorrectScanLogRow(view: ApiIncorrectScanLogView): IncorrectScanLogRow {
  const routeCode = String(view.routeCode ?? '').trim()
  const routeName = String(view.routeName ?? '').trim()
  const wrongCpCode = String(view.wrongCpCode ?? '').trim()
  const wrongCpName = String(view.wrongCpName ?? '').trim()
  const correctCpCode = String(view.correctCpCode ?? '').trim()
  const correctCpName = String(view.correctCpName ?? '').trim()
  const createdName = String(view.createdName ?? '').trim()

  const q = [
    routeCode,
    routeName,
    wrongCpCode,
    wrongCpName,
    correctCpCode,
    correctCpName,
    createdName,
  ]
    .join(' ')
    .toLowerCase()

  return {
    scql_id: Number(view.scqlId ?? 0),
    ps_id: Number(view.psId ?? 0),
    route_id: Number(view.routeId ?? 0),
    route_code: routeCode,
    route_name: routeName,
    ps_start_at: String(view.psStartAt ?? ''),
    ps_end_at: String(view.psEndAt ?? ''),
    created_at: String(view.createdAt ?? ''),
    wrong_cp_id: Number(view.wrongCpId ?? 0),
    wrong_cp_code: wrongCpCode,
    wrong_cp_name: wrongCpName,
    correct_cp_id: Number(view.correctCpId ?? 0),
    correct_cp_code: correctCpCode,
    correct_cp_name: correctCpName,
    created_name: createdName,
    _q: q,
  }
}

type FetchIncorrectScanLogRowsParams = ApiPageParams & {
  createdAtFrom?: Date | null
  createdAtTo?: Date | null
}

export async function fetchIncorrectScanLogRows(
  params: FetchIncorrectScanLogRowsParams = {},
): Promise<ApiPagedResult<IncorrectScanLogRow>> {
  const body: Record<string, any> = {}
  appendPageParams(body, params)

  if (params.createdAtFrom instanceof Date && Number.isFinite(params.createdAtFrom.getTime())) {
    body.createdAtFrom = toApiDateTimeZ(params.createdAtFrom)
  }

  if (params.createdAtTo instanceof Date && Number.isFinite(params.createdAtTo.getTime())) {
    body.createdAtTo = toApiDateTimeZ(params.createdAtTo)
  }

  const res = await http.post(endpoints.report.scanCpQrLog, body)
  const payload = ensureSuccess<
    | ApiQueryResultData<ApiIncorrectScanLogView>
    | ApiIncorrectScanLogView[]
    | ApiIncorrectScanLogView
  >(res.data).data
  const paged = normalizePagedData<ApiIncorrectScanLogView>(payload)
  const rows = paged.items
    .map(normalizeIncorrectScanLogRow)
    .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))

  return {
    ...paged,
    items: rows,
  }
}

export const SECURITY_ROLE_ID = 4

// Holiday patrol shifts are planned under a dedicated role; holiday report pages query with this.
export const HOLIDAY_PATROL_SHIFT_ROLE_ID = 3

function normalizeDateOnly(value: Date) {
  const y = value.getFullYear()
  const m = String(value.getMonth() + 1).padStart(2, '0')
  const d = String(value.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function startOfLocalDay(value: Date) {
  const d = new Date(value)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfLocalDay(value: Date) {
  const d = new Date(value)
  d.setHours(23, 59, 59, 999)
  return d
}

function minDate(a: Date, b: Date) {
  return a.getTime() <= b.getTime() ? a : b
}

function maxDate(a: Date, b: Date) {
  return a.getTime() >= b.getTime() ? a : b
}

function isSameLocalDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function eachDateInclusive(dateFrom: Date, dateTo: Date) {
  const start = startOfLocalDay(dateFrom)
  const end = startOfLocalDay(dateTo)

  const dates: Date[] = []
  const cursor = new Date(start)

  while (cursor.getTime() <= end.getTime()) {
    dates.push(new Date(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }

  return dates
}

function buildPlannedShiftStart(view: ApiPlannedPatrolShiftView) {
  const year = Number(view.psYear ?? 0)
  const month = Number(view.psMonth ?? 0)
  const day = Number(view.psDay ?? 0)
  const hourFrom = Number(view.psHourFrom ?? 0)

  if (!year || !month || !day) return null

  const d = new Date(year, month - 1, day, hourFrom, 0, 0, 0)
  return Number.isFinite(d.getTime()) ? d : null
}

function buildPlannedShiftEnd(view: ApiPlannedPatrolShiftView) {
  const year = Number(view.psYear ?? 0)
  const month = Number(view.psMonth ?? 0)
  const day = Number(view.psDay ?? 0)
  const hourTo = Number(view.psHourTo ?? 0)

  if (!year || !month || !day) return null

  const d = new Date(year, month - 1, day, hourTo, 59, 59, 999)
  return Number.isFinite(d.getTime()) ? d : null
}

function formatActualShiftProblemTime(value: unknown) {
  const raw = String(value ?? '').trim()
  if (!raw) return '-'

  const d = new Date(raw)
  if (!Number.isFinite(d.getTime())) return raw

  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function isOutsideShiftWindow(value: Date | null, shiftStart: Date | null, shiftEnd: Date | null) {
  if (!value || !shiftStart || !shiftEnd) return false

  const t = value.getTime()
  return t < shiftStart.getTime() || t > shiftEnd.getTime()
}

// function buildActualShiftStart(view: ApiPatrolShiftReportView): Date | null {
//   const points = Array.isArray(view.pointReports) ? view.pointReports : []

//   const pointTimes = points
//     .map((point) => {
//       const raw = String(point?.reportAt ?? '').trim()
//       if (!raw) return null

//       const d = new Date(raw)
//       return Number.isFinite(d.getTime()) ? d : null
//     })
//     .filter((d): d is Date => d != null)
//     .sort((a, b) => a.getTime() - b.getTime())

//   const firstPointTime = pointTimes[0] ?? null
//   if (firstPointTime) {
//     return firstPointTime
//   }

//   const reportTimeFrom = String(view.reportTimeFrom ?? '').trim()
//   if (reportTimeFrom) {
//     const d = new Date(reportTimeFrom)
//     if (Number.isFinite(d.getTime())) return d
//   }

//   return null
// }

function isWithinWindow(value: Date | null, windowStart: Date, windowEnd: Date) {
  if (!value || !Number.isFinite(value.getTime())) return false
  const t = value.getTime()
  return t >= windowStart.getTime() && t <= windowEnd.getTime()
}

// async function fetchTotalPatrolShiftByDate(date: Date) {
//   const body = {
//     psDay: date.getDate(),
//     psMonth: date.getMonth() + 1,
//     psYear: date.getFullYear(),
//     roleId: SECURITY_ROLE_ID,
//   }

//   const res = await http.post(endpoints.report.totalPatrolShift, body)
//   const payload = ensureSuccess<ApiPatrolShiftReportView[] | ApiPatrolShiftReportView>(
//     res.data,
//   ).data
//   return asArray(payload)
// }

function buildLocalDateCacheKey(date: Date) {
  return normalizeDateOnly(date)
}

function getPatrolSummaryDetailCacheKey(dateKey: string, areaId: number) {
  return `${dateKey}::${areaId}`
}

function indexActualPatrolShiftViewsByDate(views: ApiPatrolShiftReportView[]) {
  const map = new Map<string, ApiPatrolShiftReportView[]>()

  for (const view of views) {
    const dateKey = buildPatrolShiftViewDateKey(view)
    if (!dateKey) continue

    const current = map.get(dateKey) ?? []
    current.push(view)
    map.set(dateKey, current)
  }

  return map
}

function clearPatrolSummaryDetailContextCache() {
  patrolSummaryDetailContextCache.clear()
}

async function fetchPlannedPatrolShiftByDateCached(date: Date, roleId = SECURITY_ROLE_ID) {
  const cacheKey = `${roleId}::${buildLocalDateCacheKey(date)}`
  const cached = plannedPatrolShiftDayCache.get(cacheKey)
  if (cached) return cached

  const existingPromise = plannedPatrolShiftDayPromiseCache.get(cacheKey)
  if (existingPromise) return existingPromise

  const promise = fetchPlannedPatrolShiftByDate(date, roleId)
    .then((rows) => {
      plannedPatrolShiftDayCache.set(cacheKey, rows)
      plannedPatrolShiftDayPromiseCache.delete(cacheKey)
      return rows
    })
    .catch((error) => {
      plannedPatrolShiftDayPromiseCache.delete(cacheKey)
      throw error
    })

  plannedPatrolShiftDayPromiseCache.set(cacheKey, promise)
  return promise
}

function dedupePlannedPatrolShiftViews(views: ApiPlannedPatrolShiftView[]) {
  const map = new Map<string, ApiPlannedPatrolShiftView>()

  for (const view of views) {
    const psId = Number(view.psId ?? 0)
    const routeId = Number(view.routeId ?? 0)
    const areaId = Number(view.areaId ?? 0)
    const dateKey = formatShiftDatePrefix(view)
    const hourFrom = Number(view.psHourFrom ?? 0)
    const hourTo = Number(view.psHourTo ?? 0)
    const routeName = String(view.routeName ?? '').trim()
    const key =
      psId > 0 ? `ps:${psId}` : `${dateKey}|${areaId}|${routeId}|${routeName}|${hourFrom}|${hourTo}`

    if (!map.has(key)) {
      map.set(key, view)
    }
  }

  return [...map.values()]
}

async function fetchPlannedPatrolShiftByDateRangeCached(
  dateFrom: Date,
  dateTo: Date,
  roleId = SECURITY_ROLE_ID,
) {
  const dates = eachDateInclusive(dateFrom, dateTo)
  const concurrency = 3
  const results: ApiPlannedPatrolShiftView[] = []

  for (let index = 0; index < dates.length; index += concurrency) {
    const chunk = dates.slice(index, index + concurrency)
    const rows = await Promise.all(chunk.map((date) => fetchPlannedPatrolShiftByDateCached(date, roleId)))
    results.push(...rows.flat())
  }

  return dedupePlannedPatrolShiftViews(results)
}

async function fetchPlannedPatrolShiftRange(
  dateFrom: Date,
  dateTo: Date,
  roleId = SECURITY_ROLE_ID,
) {
  const body = {
    ...buildPatrolRangeBody(dateFrom, dateTo),
    roleId,
  }

  try {
    const res = await http.post(endpoints.patrolShiftView.getList, body)
    const payload = ensureSuccess<
      | ApiQueryResultData<ApiPlannedPatrolShiftView>
      | ApiPlannedPatrolShiftView[]
      | ApiPlannedPatrolShiftView
    >(res.data).data
    return dedupePlannedPatrolShiftViews(
      normalizePagedData<ApiPlannedPatrolShiftView>(payload).items,
    )
  } catch (error) {
    return fetchPlannedPatrolShiftByDateRangeCached(dateFrom, dateTo, roleId)
  }
}

async function fetchPatrolShiftReportViewPage(
  dateFrom?: Date | null,
  dateTo?: Date | null,
  params: FetchPatrolShiftReportRowsParams = {},
): Promise<ApiPagedResult<ApiPatrolShiftReportView>> {
  const body: Record<string, any> = buildPatrolDetailReportRequestBody(dateFrom, dateTo)
  appendPageParams(body, params)

  if (params.areaId != null && Number.isFinite(Number(params.areaId))) {
    body.areaId = Number(params.areaId)
  }

  if (params.routeId != null && Number.isFinite(Number(params.routeId))) {
    body.routeId = Number(params.routeId)
  }

  const reportBy = String(params.reportBy ?? '').trim()
  if (reportBy) body.reportBy = reportBy

  const res = await http.post(endpoints.report.patrolDetailReport, body)
  const payload = ensureSuccess<
    | ApiQueryResultData<ApiPatrolShiftReportView>
    | ApiPatrolShiftReportView[]
    | ApiPatrolShiftReportView
  >(res.data).data
  const paged = normalizePagedData<ApiPatrolShiftReportView>(payload)

  return {
    ...paged,
    items: dedupePatrolShiftReportViews(paged.items),
  }
}

async function fetchPatrolShiftReportViews(dateFrom?: Date | null, dateTo?: Date | null) {
  const body = buildPatrolDetailReportRequestBody(dateFrom, dateTo)

  if (Object.keys(body).length > 0) {
    try {
      const res = await http.post(endpoints.report.patrolDetailReport, body)
      const payload = ensureSuccess<
        | ApiQueryResultData<ApiPatrolShiftReportView>
        | ApiPatrolShiftReportView[]
        | ApiPatrolShiftReportView
      >(res.data).data
      return dedupePatrolShiftReportViews(
        normalizePagedData<ApiPatrolShiftReportView>(payload).items,
      )
    } catch (error) {
      const range = normalizeDateRange(dateFrom, dateTo)
      if (!range) throw error

      const dates = eachDateInclusive(range.from, range.to)
      const concurrency = 3
      const results: ApiPatrolShiftReportView[] = []

      for (let index = 0; index < dates.length; index += concurrency) {
        const chunk = dates.slice(index, index + concurrency)
        const rows = await Promise.all(chunk.map((date) => fetchPatrolShiftReportViewsByDay(date)))
        results.push(...rows.flat())
      }

      return dedupePatrolShiftReportViews(results)
    }
  }

  const res = await http.post(endpoints.report.patrolDetailReport, {})
  const payload = ensureSuccess<
    | ApiQueryResultData<ApiPatrolShiftReportView>
    | ApiPatrolShiftReportView[]
    | ApiPatrolShiftReportView
  >(res.data).data
  return dedupePatrolShiftReportViews(normalizePagedData<ApiPatrolShiftReportView>(payload).items)
}

async function fetchPlannedPatrolShiftByDate(date: Date, roleId = SECURITY_ROLE_ID) {
  const body = {
    psDay: date.getDate(),
    psMonth: date.getMonth() + 1,
    psYear: date.getFullYear(),
    roleId,
  }

  const res = await http.post(endpoints.patrolShiftView.getList, body)

  const payload = ensureSuccess<
    | ApiQueryResultData<ApiPlannedPatrolShiftView>
    | ApiPlannedPatrolShiftView[]
    | ApiPlannedPatrolShiftView
  >(res.data).data
  return normalizePagedData<ApiPlannedPatrolShiftView>(payload).items
}

function hasActualPatrolData(view: ApiPlannedPatrolShiftView) {
  const startAt = String(view.psStartAt ?? '').trim()
  const endAt = String(view.psEndAt ?? '').trim()

  return !!startAt || !!endAt
}

function formatSummaryDuration(hours: number, minutes: number, seconds: number) {
  const h = Number.isFinite(hours) ? Math.max(0, Math.trunc(hours)) : 0
  const m = Number.isFinite(minutes) ? Math.max(0, Math.trunc(minutes)) : 0
  const s = Number.isFinite(seconds) ? Math.max(0, Math.trunc(seconds)) : 0

  if (h > 0) {
    return `${h}:${pad2(m)}:${pad2(s)}`
  }

  return `${pad2(m)}:${pad2(s)}`
}

function resolveSummaryAbnormalIssuePriority(view: ApiPlannedPatrolShiftView) {
  if (Boolean(view.timeFastProblem)) {
    return 'too_fast'
  }

  if (Boolean(view.timeSlowProblem)) {
    return 'too_slow'
  }

  if (Boolean(view.pointProblem)) {
    return 'insufficient'
  }

  if (Boolean(view.shiftProblem)) {
    return 'shift'
  }

  return null
}

function buildMissedPatrolDetails(
  views: ApiPlannedPatrolShiftView[],
): PatrolSummaryMissedPatrolDetailRow[] {
  return views.map((item, index) => ({
    row_id: `${Number(item.psId ?? 0)}-${Number(item.routeId ?? 0)}-${index}`,
    route_name: String(item.routeName ?? '').trim() || '-',
    patrol_time: extractShiftTimeRange(item) || '-',
  }))
}

function buildTimeProblemDetails(
  views: ApiPlannedPatrolShiftView[],
  threshold: 'min' | 'max',
): PatrolSummaryTimeProblemDetailRow[] {
  return [...views]
    .sort((a, b) => {
      const aStart = buildPlannedShiftStart(a)
      const bStart = buildPlannedShiftStart(b)
      const aStartTime =
        aStart && Number.isFinite(aStart.getTime()) ? aStart.getTime() : Number.MAX_SAFE_INTEGER
      const bStartTime =
        bStart && Number.isFinite(bStart.getTime()) ? bStart.getTime() : Number.MAX_SAFE_INTEGER
      if (aStartTime !== bStartTime) return aStartTime - bStartTime

      const aEnd = buildPlannedShiftEnd(a)
      const bEnd = buildPlannedShiftEnd(b)
      const aEndTime =
        aEnd && Number.isFinite(aEnd.getTime()) ? aEnd.getTime() : Number.MAX_SAFE_INTEGER
      const bEndTime =
        bEnd && Number.isFinite(bEnd.getTime()) ? bEnd.getTime() : Number.MAX_SAFE_INTEGER
      if (aEndTime !== bEndTime) return aEndTime - bEndTime

      return Number(a.psId ?? 0) - Number(b.psId ?? 0)
    })
    .map((item, index) => ({
      row_id: `${Number(item.psId ?? 0)}-${Number(item.routeId ?? 0)}-${threshold}-${index}`,
      patrol_time:
        [formatShiftDatePrefix(item), extractShiftTimeRange(item)].filter(Boolean).join(' ') || '-',
      actual_patrol_time: formatSummaryDuration(
        Number(item.realityHours ?? 0),
        Number(item.realityMinutes ?? 0),
        Number(item.realitySeconds ?? 0),
      ),
      standard_patrol_time:
        threshold === 'min'
          ? formatSummaryDuration(
              Number(item.planMinHours ?? 0),
              Number(item.planMinMinutes ?? 0),
              Number(item.planMinSeconds ?? 0),
            )
          : formatSummaryDuration(
              Number(item.planMaxHours ?? 0),
              Number(item.planMaxMinutes ?? 0),
              Number(item.planMaxSeconds ?? 0),
            ),
    }))
}

function buildPatrolShiftViewDateKey(view: ApiPatrolShiftReportView) {
  const raw = String(view.reportTimeFrom ?? '').trim()
  if (!raw) return ''

  const d = new Date(raw)
  if (!Number.isFinite(d.getTime())) return ''
  return normalizeDateOnly(d)
}

function buildInsufficientPatrolDetails(
  areaName: string,
  views: ApiPlannedPatrolShiftView[],
  actualViewMap: Map<number, ApiPatrolShiftReportView>,
): PatrolSummaryInsufficientPatrolDetailRow[] {
  const rows: Array<
    PatrolSummaryInsufficientPatrolDetailRow & {
      _shift_start_time: number
      _shift_end_time: number
      _detail_order: number
    }
  > = []
  const shiftColorMap = buildSummaryShiftColorMap(views)

  const sortedViews = [...views].sort((a, b) => {
    const aStart = buildPlannedShiftStart(a)
    const bStart = buildPlannedShiftStart(b)
    const aStartTime =
      aStart && Number.isFinite(aStart.getTime()) ? aStart.getTime() : Number.MAX_SAFE_INTEGER
    const bStartTime =
      bStart && Number.isFinite(bStart.getTime()) ? bStart.getTime() : Number.MAX_SAFE_INTEGER
    if (aStartTime !== bStartTime) return aStartTime - bStartTime

    const aEnd = buildPlannedShiftEnd(a)
    const bEnd = buildPlannedShiftEnd(b)
    const aEndTime =
      aEnd && Number.isFinite(aEnd.getTime()) ? aEnd.getTime() : Number.MAX_SAFE_INTEGER
    const bEndTime =
      bEnd && Number.isFinite(bEnd.getTime()) ? bEnd.getTime() : Number.MAX_SAFE_INTEGER
    if (aEndTime !== bEndTime) return aEndTime - bEndTime

    return Number(a.psId ?? 0) - Number(b.psId ?? 0)
  })

  for (const item of sortedViews) {
    const psId = Number(item.psId ?? 0)
    const actualView = actualViewMap.get(psId)
    const actualPoints = Array.isArray(actualView?.pointReports) ? actualView.pointReports : []
    const actualPointNameSet = new Set(
      actualPoints
        .map((point) =>
          String(point?.cpName ?? '')
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
    )

    const plannedRouteDetails = Array.isArray(item.routeDetails) ? item.routeDetails : []
    const missingDetails = plannedRouteDetails.filter((detail) => {
      const cpNameKey = String(detail?.cpName ?? '')
        .trim()
        .toLowerCase()
      if (!cpNameKey) return false
      return !actualPointNameSet.has(cpNameKey)
    })

    const shiftStart = buildPlannedShiftStart(item)
    const shiftEnd = buildPlannedShiftEnd(item)
    const shiftStartTime =
      shiftStart && Number.isFinite(shiftStart.getTime())
        ? shiftStart.getTime()
        : Number.MAX_SAFE_INTEGER
    const shiftEndTime =
      shiftEnd && Number.isFinite(shiftEnd.getTime()) ? shiftEnd.getTime() : Number.MAX_SAFE_INTEGER

    for (const [detailIndex, detail] of missingDetails.entries()) {
      rows.push({
        row_id: `${psId}-${Number(detail?.cpId ?? 0)}-${detailIndex}`,
        area_name: areaName || `Area ${Number(item.areaId ?? 0)}`,
        cp_name: String(detail?.cpName ?? '').trim() || '-',
        patrol_time:
          [formatShiftDatePrefix(item), extractShiftTimeRange(item)].filter(Boolean).join(' ') ||
          '-',
        actual_time: 'No Data',
        guard_name: String(actualView?.reportName ?? item.reportName ?? '').trim() || '-',
        event_information: '',
        shift_color: shiftColorMap.get(psId) ?? '#ffeeba',
        _shift_start_time: shiftStartTime,
        _shift_end_time: shiftEndTime,
        _detail_order: detailIndex,
      })
    }
  }

  return rows
    .sort((a, b) => {
      if (a._shift_start_time !== b._shift_start_time) {
        return a._shift_start_time - b._shift_start_time
      }
      if (a._shift_end_time !== b._shift_end_time) return a._shift_end_time - b._shift_end_time
      if (a._detail_order !== b._detail_order) return a._detail_order - b._detail_order
      return String(a.row_id ?? '').localeCompare(String(b.row_id ?? ''))
    })
    .map(
      ({
        _shift_start_time: _ignoredShiftStartTime,
        _shift_end_time: _ignoredShiftEndTime,
        _detail_order: _ignoredDetailOrder,
        ...row
      }) => row,
    )
}

function buildShiftProblemDetails(
  views: ApiPlannedPatrolShiftView[],
  actualViewMap: Map<number, ApiPatrolShiftReportView>,
): PatrolSummaryShiftProblemDetailRow[] {
  const rows: Array<
    PatrolSummaryShiftProblemDetailRow & {
      _shift_start_time: number
      _shift_end_time: number
      _sort_time: number
      _sort_index: number
      _ps_id: number
    }
  > = []
  const shiftColorMap = buildSummaryShiftColorMap(views)

  const sortedViews = [...views].sort((a, b) => {
    const aStart = buildPlannedShiftStart(a)
    const bStart = buildPlannedShiftStart(b)
    const aStartTime =
      aStart && Number.isFinite(aStart.getTime()) ? aStart.getTime() : Number.MAX_SAFE_INTEGER
    const bStartTime =
      bStart && Number.isFinite(bStart.getTime()) ? bStart.getTime() : Number.MAX_SAFE_INTEGER
    if (aStartTime !== bStartTime) return aStartTime - bStartTime

    const aEnd = buildPlannedShiftEnd(a)
    const bEnd = buildPlannedShiftEnd(b)
    const aEndTime =
      aEnd && Number.isFinite(aEnd.getTime()) ? aEnd.getTime() : Number.MAX_SAFE_INTEGER
    const bEndTime =
      bEnd && Number.isFinite(bEnd.getTime()) ? bEnd.getTime() : Number.MAX_SAFE_INTEGER
    if (aEndTime !== bEndTime) return aEndTime - bEndTime

    return Number(a.psId ?? 0) - Number(b.psId ?? 0)
  })

  for (const item of sortedViews) {
    const psId = Number(item.psId ?? 0)
    const actualView = actualViewMap.get(psId)
    const pointReports = Array.isArray(actualView?.pointReports) ? actualView.pointReports : []
    const shiftStart = buildPlannedShiftStart(item)
    const shiftEnd = buildPlannedShiftEnd(item)
    const shiftStartTime =
      shiftStart && Number.isFinite(shiftStart.getTime())
        ? shiftStart.getTime()
        : Number.MAX_SAFE_INTEGER
    const shiftEndTime =
      shiftEnd && Number.isFinite(shiftEnd.getTime()) ? shiftEnd.getTime() : Number.MAX_SAFE_INTEGER
    const patrolTime = extractShiftTimeRange(item) || '-'
    const routeName = String(actualView?.routeName ?? item.routeName ?? '').trim() || '-'

    for (const [pointIndex, point] of pointReports.entries()) {
      const actualTimeRaw = String(point?.reportAt ?? '').trim()
      const actualTime = actualTimeRaw ? new Date(actualTimeRaw) : null
      const sortTime =
        actualTime && Number.isFinite(actualTime.getTime())
          ? actualTime.getTime()
          : Number.MAX_SAFE_INTEGER

      rows.push({
        row_id: `${psId}-${Number(point?.prId ?? 0)}-${pointIndex}`,
        route_name: routeName,
        cp_name: String(point?.cpName ?? '').trim() || '-',
        patrol_time: patrolTime,
        actual_time: formatActualShiftProblemTime(actualTimeRaw),
        guard_name:
          String(point?.reportName ?? actualView?.reportName ?? item.reportName ?? '').trim() ||
          '-',
        is_out_of_shift: isOutsideShiftWindow(actualTime, shiftStart, shiftEnd),
        shift_color: shiftColorMap.get(psId) ?? '#ffeeba',
        _shift_start_time: shiftStartTime,
        _shift_end_time: shiftEndTime,
        _sort_time: sortTime,
        _sort_index: pointIndex,
        _ps_id: psId,
      })
    }
  }

  return rows
    .sort((a, b) => {
      if (a._shift_start_time !== b._shift_start_time) {
        return a._shift_start_time - b._shift_start_time
      }
      if (a._shift_end_time !== b._shift_end_time) return a._shift_end_time - b._shift_end_time
      if (a._sort_time !== b._sort_time) return a._sort_time - b._sort_time
      if (a._ps_id !== b._ps_id) return a._ps_id - b._ps_id
      return a._sort_index - b._sort_index
    })
    .map(
      ({
        _shift_start_time: _ignoredShiftStartTime,
        _shift_end_time: _ignoredShiftEndTime,
        _sort_time: _ignoredSortTime,
        _sort_index: _ignoredSortIndex,
        _ps_id: _ignoredPsId,
        ...row
      }) => row,
    )
}

function buildActualPatrolAnchor(view: ApiPlannedPatrolShiftView): Date | null {
  const candidates = [view.psStartAt, view.psEndAt]

  for (const rawValue of candidates) {
    const raw = String(rawValue ?? '').trim()
    if (!raw) continue

    const d = new Date(raw)
    if (Number.isFinite(d.getTime())) return d
  }

  return null
}

function resolveRoutesChartWindowEnd(windowStart: Date, windowEnd: Date) {
  const now = new Date()
  const startTime = windowStart.getTime()
  const endTime = windowEnd.getTime()
  const nowTime = now.getTime()

  if (startTime <= nowTime && nowTime <= endTime) {
    return now
  }

  return windowEnd
}

function buildRoutesChartHourLabel(view: ApiPlannedPatrolShiftView, actualAt: Date | null) {
  const date = actualAt ?? buildPlannedShiftStart(view)
  if (!date) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hourFrom = Number(view.psHourFrom ?? NaN)
  const hourTo = Number(view.psHourTo ?? NaN)
  const hour = Number.isFinite(hourFrom) ? hourFrom : hourTo

  if (!Number.isFinite(hour)) {
    return `${year}-${month}-${day}`
  }

  return `${year}-${month}-${day} ${hour}h`
}

export async function fetchRoutesChartShiftNodes(
  from: Date,
  to: Date,
  roleId = SECURITY_ROLE_ID,
): Promise<RoutesChartShiftNode[]> {
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())) return []
  if (from.getTime() > to.getTime()) return []

  const windowStart = new Date(from)
  const windowEnd = resolveRoutesChartWindowEnd(windowStart, new Date(to))
  const views = await fetchPlannedPatrolShiftRange(windowStart, windowEnd, roleId)

  return views
    .filter((view: ApiPlannedPatrolShiftView) => hasActualPatrolData(view))
    .map((view: ApiPlannedPatrolShiftView) => ({
      view,
      actualAt: buildActualPatrolAnchor(view),
    }))
    .filter((item: { view: ApiPlannedPatrolShiftView; actualAt: Date | null }) =>
      isWithinWindow(item.actualAt, windowStart, windowEnd),
    )
    .map(({ view, actualAt }: { view: ApiPlannedPatrolShiftView; actualAt: Date | null }) => {
      const realitySecond = Number(view.realitySecond ?? 0)

      return {
        ps_id: Number(view.psId ?? 0),
        route_id: Number(view.routeId ?? 0),
        route_name: String(view.routeName ?? '').trim(),
        patrol_at: actualAt?.toISOString() ?? '',
        patrol_label: buildRoutesChartHourLabel(view, actualAt),
        reality_second: realitySecond,
        reality_minute: Number((realitySecond / 60).toFixed(2)),
        ps_hour_from: Number.isFinite(Number(view.psHourFrom ?? NaN))
          ? Number(view.psHourFrom)
          : null,
        ps_hour_to: Number.isFinite(Number(view.psHourTo ?? NaN)) ? Number(view.psHourTo) : null,
      }
    })
    .filter((item: RoutesChartShiftNode) => item.route_id > 0)
    .sort((a: RoutesChartShiftNode, b: RoutesChartShiftNode) => {
      const aTime = new Date(a.patrol_at).getTime()
      const bTime = new Date(b.patrol_at).getTime()
      return aTime - bTime
    })
}

export async function fetchPatrolSummaryRows(
  dateFrom: Date,
  dateTo: Date,
  roleId = SECURITY_ROLE_ID,
): Promise<PatrolSummaryReportRow[]> {
  const from = new Date(dateFrom)
  const to = new Date(dateTo)

  if (from.getTime() > to.getTime()) {
    const tmp = new Date(from)
    from.setTime(to.getTime())
    to.setTime(tmp.getTime())
  }

  const days = eachDateInclusive(from, to)
  const now = new Date()
  const rows: PatrolSummaryReportRow[] = []

  clearPatrolSummaryDetailContextCache()

  const [actualShiftViews, allPlannedViews] = await Promise.all([
    fetchPatrolShiftReportViews(from, to),
    fetchPlannedPatrolShiftByDateRangeCached(from, to, roleId),
  ])

  const actualViewsByDate = indexActualPatrolShiftViewsByDate(actualShiftViews)
  const plannedViewsByDate = new Map<string, ApiPlannedPatrolShiftView[]>()

  for (const view of allPlannedViews) {
    const shiftStart = buildPlannedShiftStart(view)
    if (!shiftStart) continue

    const dateKey = normalizeDateOnly(shiftStart)
    const current = plannedViewsByDate.get(dateKey) ?? []
    current.push(view)
    plannedViewsByDate.set(dateKey, current)
  }

  for (const day of days) {
    let windowStart = maxDate(startOfLocalDay(day), from)
    let windowEnd = minDate(endOfLocalDay(day), to)

    if (isSameLocalDate(day, now)) {
      windowEnd = minDate(windowEnd, now)
    }

    if (windowStart.getTime() > windowEnd.getTime()) {
      continue
    }

    const dateLabel = normalizeDateOnly(day)
    const plannedViews = plannedViewsByDate.get(dateLabel) ?? []

    const filteredPlannedViews = plannedViews.filter((item) =>
      isWithinWindow(buildPlannedShiftStart(item), windowStart, windowEnd),
    )

    const actualViewsForDay = actualViewsByDate.get(dateLabel) ?? []
    const actualViewMap = new Map<number, ApiPatrolShiftReportView>(
      actualViewsForDay.map((item) => [Number(item.psId ?? 0), item]),
    )

    const areaIds = new Set<number>()
    for (const item of filteredPlannedViews) {
      const areaId = Number(item.areaId ?? 0)
      if (areaId > 0) areaIds.add(areaId)
    }

    for (const areaId of [...areaIds].sort((a, b) => a - b)) {
      const plannedRows = filteredPlannedViews.filter((item) => Number(item.areaId ?? 0) === areaId)

      const requiredCount = plannedRows.length
      const actualRows = plannedRows.filter(hasActualPatrolData)
      const missedRows = plannedRows.filter((item) => !hasActualPatrolData(item))

      const actualCount = actualRows.length
      const missedCount = missedRows.length

      const tooFastPatrolRows = actualRows.filter(
        (item) => resolveSummaryAbnormalIssuePriority(item) === 'too_fast',
      )
      const tooSlowPatrolRows = actualRows.filter(
        (item) => resolveSummaryAbnormalIssuePriority(item) === 'too_slow',
      )
      const insufficientRows = actualRows.filter(
        (item) => resolveSummaryAbnormalIssuePriority(item) === 'insufficient',
      )
      const shiftProblemRows = actualRows.filter(
        (item) => resolveSummaryAbnormalIssuePriority(item) === 'shift',
      )

      const tooFastPatrolCount = tooFastPatrolRows.length
      const tooSlowPatrolCount = tooSlowPatrolRows.length
      const insufficientCount = insufficientRows.length
      const shiftProblemCount = shiftProblemRows.length

      const abnormalActualCount =
        tooFastPatrolCount + tooSlowPatrolCount + insufficientCount + shiftProblemCount
      const abnormalTotal = missedCount + abnormalActualCount
      const abnormalRate = requiredCount > 0 ? (abnormalTotal / requiredCount) * 100 : 0
      const detailCacheKey = getPatrolSummaryDetailCacheKey(dateLabel, areaId)
      const areaName = `Area ${areaId}`

      patrolSummaryDetailContextCache.set(detailCacheKey, {
        areaName,
        actualViewMap,
        missedRows,
        tooSlowRows: tooSlowPatrolRows,
        tooFastRows: tooFastPatrolRows,
        insufficientRows,
        shiftProblemRows,
        detailRowsCache: {},
      })

      rows.push({
        date_key: dateLabel,
        date_label: dateLabel,
        area_id: areaId,
        area_name: areaName,
        required_count: requiredCount,
        actual_count: actualCount,
        missed_count: missedCount,
        too_slow_problem_count: tooSlowPatrolCount,
        too_fast_problem_count: tooFastPatrolCount,
        insufficient_count: insufficientCount,
        shift_problem_count: shiftProblemCount,
        abnormal_rate: Number(abnormalRate.toFixed(2)),
        missed_patrol_details: [],
        too_slow_problem_details: [],
        too_fast_problem_details: [],
        insufficient_patrol_details: [],
        shift_problem_details: [],
        detail_cache_key: detailCacheKey,
      })
    }
  }

  return rows.sort((a, b) => {
    if (a.date_key === b.date_key) return a.area_name.localeCompare(b.area_name)
    return a.date_key.localeCompare(b.date_key)
  })
}

export async function fetchPatrolSummaryDetailRows(
  row: PatrolSummaryReportRow | null | undefined,
  detailKind: PatrolSummaryDetailKind,
): Promise<
  | PatrolSummaryMissedPatrolDetailRow[]
  | PatrolSummaryTimeProblemDetailRow[]
  | PatrolSummaryInsufficientPatrolDetailRow[]
  | PatrolSummaryShiftProblemDetailRow[]
> {
  const cacheKey = String(row?.detail_cache_key ?? '').trim()
  if (!cacheKey) return []

  const context = patrolSummaryDetailContextCache.get(cacheKey)
  if (!context) return []

  const cachedRows = context.detailRowsCache[detailKind]
  if (Array.isArray(cachedRows)) {
    return cachedRows
  }

  let rows:
    | PatrolSummaryMissedPatrolDetailRow[]
    | PatrolSummaryTimeProblemDetailRow[]
    | PatrolSummaryInsufficientPatrolDetailRow[]
    | PatrolSummaryShiftProblemDetailRow[] = []

  switch (detailKind) {
    case 'missed':
      rows = buildMissedPatrolDetails(context.missedRows)
      break
    case 'too_slow':
      rows = buildTimeProblemDetails(context.tooSlowRows, 'max')
      break
    case 'too_fast':
      rows = buildTimeProblemDetails(context.tooFastRows, 'min')
      break
    case 'insufficient':
      rows = buildInsufficientPatrolDetails(
        context.areaName,
        context.insufficientRows,
        context.actualViewMap,
      )
      break
    case 'shift':
      rows = buildShiftProblemDetails(context.shiftProblemRows, context.actualViewMap)
      break
    default:
      rows = []
      break
  }

  context.detailRowsCache[detailKind] = rows
  return rows
}
