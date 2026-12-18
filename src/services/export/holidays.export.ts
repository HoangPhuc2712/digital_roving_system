import type ExcelJS from 'exceljs'
import { createExcelWorkbook } from './excelWorkbook'
import type { HolidayRow } from '@/modules/holidays/holidays.types'
import { parseDateOnly } from '@/modules/holidays/holidays.api'
import { excelT } from './exportI18n'

function applyBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  }
}

async function saveWorkbook(wb: ExcelJS.Workbook, fileName: string) {
  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}

function formatDisplayDate(value?: string) {
  const d = parseDateOnly(value)
  if (!d) return '-'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${d.getFullYear()}`
}

function formatDateTime(iso?: string) {
  const raw = String(iso ?? '')
  if (!raw) return '-'
  const d = new Date(raw)
  if (!Number.isFinite(d.getTime())) return raw

  const pad2 = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export async function exportHolidaysXlsx(params: { rows: HolidayRow[]; fileName: string }) {
  const wb = await createExcelWorkbook()
  const ws = wb.addWorksheet(excelT('breadcrumb.holidays', 'Holidays'))

  ws.columns = [
    { header: excelT('holidayList.holidayCode', 'Code'), key: 'code', width: 14 },
    { header: excelT('holidayList.holidayName', 'Name'), key: 'name', width: 28 },
    {
      header: excelT('holidayList.startDate', 'Start Date'),
      key: 'start_date',
      width: 16,
    },
    { header: excelT('holidayList.endDate', 'End Date'), key: 'end_date', width: 16 },
    { header: excelT('holidayList.status', 'Status'), key: 'status', width: 18 },
    { header: excelT('holidayList.description', 'Description'), key: 'description', width: 36 },
    { header: excelT('holidayList.createdAt', 'Created At'), key: 'created_at', width: 20 },
    { header: excelT('holidayList.updatedAt', 'Updated At'), key: 'updated_at', width: 20 },
  ]

  for (const row of params.rows ?? []) {
    ws.addRow({
      code: row.code || '-',
      name: row.name || '-',
      start_date: formatDisplayDate(row.start_date),
      end_date: formatDisplayDate(row.end_date),
      status: row.is_active
        ? excelT('holidayForm.statusOptions.active', 'Active')
        : excelT('holidayForm.statusOptions.inactive', 'Inactive'),
      description: row.description || '-',
      created_at: formatDateTime(row.created_at),
      updated_at: formatDateTime(row.updated_at),
    })
  }

  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    row.height = 20
    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 || colNumber >= 4 ? 'center' : 'left',
        wrapText: true,
      }
      applyBorder(cell)
    })
  })

  ws.views = [{ state: 'frozen', ySplit: 1 }]
  await saveWorkbook(wb, params.fileName)
}
