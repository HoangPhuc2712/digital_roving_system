import { defineStore } from 'pinia'
import { fetchAllPagedRows, toApiPage } from '@/utils/pagination'
import type { HolidayRow } from './holidays.types'
import { fetchHolidayRowsPaged } from './holidays.api'

export const useHolidaysStore = defineStore('holidays', {
  state: () => ({
    rows: [] as HolidayRow[],
    loading: false,

    // Holiday page has no filters; kept for pagination state + router clear hook.
    first: 0,
    rowsPerPage: 25,
    totalRecords: 0,
  }),

  getters: {
    displayRows(state): HolidayRow[] {
      return state.rows
    },
  },

  actions: {
    async load() {
      this.loading = true
      try {
        const result = await fetchHolidayRowsPaged({
          page: toApiPage(this.first, this.rowsPerPage),
          pageSize: this.rowsPerPage,
        })
        this.rows = result.items
        this.totalRecords = result.totalCount
      } finally {
        this.loading = false
      }
    },

    async getRowsForExport() {
      return fetchAllPagedRows((pageParams) => fetchHolidayRowsPaged(pageParams))
    },

    clearFilters() {
      this.first = 0
    },

    setFirst(first: number) {
      this.first = first
    },

    setPage(first: number, rowsPerPage: number) {
      this.first = first
      this.rowsPerPage = rowsPerPage
    },
  },
})
