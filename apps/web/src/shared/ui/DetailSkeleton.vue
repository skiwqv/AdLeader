<script setup lang="ts">
import AppSkeleton from './AppSkeleton.vue'
</script>

<template>
  <div class="grid gap-3 pt-6">
    <AppSkeleton class="h-10 w-72" />
    <AppSkeleton class="h-45" />
    <AppSkeleton class="h-85" />
  </div>
</template>
