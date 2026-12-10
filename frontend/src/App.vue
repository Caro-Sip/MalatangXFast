<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import PageLoader from '@/components/PageLoader.vue'

const auth = useAuthStore()
</script>

<template>
  <PageLoader v-if="auth.isInitializing" />
  <RouterView v-else />
</template>

<style scoped></style>
