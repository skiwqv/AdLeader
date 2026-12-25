<script setup lang="ts">
import ConfirmHost from '@/shared/ui/ConfirmHost.vue'
import ToastHost from '@/shared/ui/ToastHost.vue'
import TooltipHost from '@/shared/ui/TooltipHost.vue'
</script>

<template>
  <RouterView />
  <ConfirmHost />
  <ToastHost />
  <TooltipHost />
</template>
