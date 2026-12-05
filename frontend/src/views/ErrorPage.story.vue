<script setup lang="ts">
import ErrorPage from './ErrorPage.vue'
</script>

<template>
  <Story title="Views/ErrorPage">
    <Variant title="404 Not Found">
      <ErrorPage kind="not-found" />
    </Variant>

    <Variant title="403 Forbidden">
      <ErrorPage kind="forbidden" />
    </Variant>

    <Variant title="500 Generic">
      <ErrorPage kind="generic" />
    </Variant>
  </Story>
</template>
