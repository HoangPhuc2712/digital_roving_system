<script setup lang="ts">
// Distinct route component for /holiday-summary-reports so Vue Router remounts
// (fresh onMounted → loads the holiday store with roleId 3) instead of
// reusing the shared PatrolSummaryReportList instance.
import PatrolSummaryReportList from './PatrolSummaryReportList.vue'
</script>

<template>
  <PatrolSummaryReportList :holiday="true" />
</template>
