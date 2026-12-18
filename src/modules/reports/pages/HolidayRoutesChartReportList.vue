<script setup lang="ts">
// Distinct route component for /holiday-routes-chart-reports so Vue Router remounts
// (fresh onMounted → loads the holiday store with roleId 3) instead of
// reusing the shared RoutesChartReportList instance.
import RoutesChartReportList from './RoutesChartReportList.vue'
</script>

<template>
  <RoutesChartReportList :holiday="true" />
</template>
