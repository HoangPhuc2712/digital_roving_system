export type HolidayRow = {
  id: number
  status: number
  code: string
  name: string
  start_date: string // YYYY-MM-DD
  end_date: string // YYYY-MM-DD
  is_active: boolean
  description: string
  created_at: string
  updated_at: string

  _q: string // search index
}
