<script setup lang="ts">
import type { User, UserRole } from '@/types'
import type { BadgeTone } from '@/utils/orderStatus'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{
  users: User[]
  currentUserId: string | number | null
  adminCount: number
  busyIds: Record<string, boolean>
}>()

defineEmits<{
  edit: [id: string | number]
  delete: [id: string | number]
}>()

const ROLE_TONES: Record<UserRole, BadgeTone> = {
  admin: 'danger',
  staff: 'warning',
  customer: 'info',
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  staff: 'Staff',
  customer: 'Customer',
}

function isSelf(user: User): boolean {
  return props.currentUserId !== null && String(user.id) === String(props.currentUserId)
}

function isDeleteDisabled(user: User): boolean {
  if (Boolean(props.busyIds[String(user.id)])) return true
  if (isSelf(user)) return true
  if (user.role === 'admin' && props.adminCount <= 1) return true
  return false
}

function deleteTooltip(user: User): string | undefined {
  if (isSelf(user)) return 'You cannot delete your own account.'
  if (user.role === 'admin' && props.adminCount <= 1) {
    return 'Cannot delete the last remaining admin.'
  }
  return undefined
}
</script>

<template>
  <section class="table-card" aria-label="Users directory">
    <div v-if="users.length === 0" class="empty">
      No users match your search.
    </div>

    <div v-else class="table-wrap">
      <table class="users-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Phone</th>
            <th scope="col">Role</th>
            <th scope="col" class="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td class="name-cell">
              <span>{{ user.name }}</span>
              <span v-if="isSelf(user)" class="you-pill">You</span>
            </td>
            <td>{{ user.email }}</td>
            <td>{{ user.phone }}</td>
            <td>
              <StatusBadge :label="ROLE_LABELS[user.role]" :tone="ROLE_TONES[user.role]" />
            </td>
            <td class="col-actions">
              <div class="action-group">
                <button
                  type="button"
                  class="tbl-btn"
                  :disabled="Boolean(busyIds[String(user.id)])"
                  @click="$emit('edit', user.id)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="tbl-btn danger"
                  :disabled="isDeleteDisabled(user)"
                  :title="deleteTooltip(user)"
                  @click="$emit('delete', user.id)"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.table-card {
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
  overflow: hidden;
}

.empty {
  padding: 2.5rem 1.25rem;
  text-align: center;
  color: var(--color-border-strong, #767676);
}

.table-wrap {
  overflow-x: auto;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.users-table th {
  padding: 0.75rem 1rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-border-strong, #767676);
  border-bottom: 1px solid #e2ddd8;
  background: var(--color-surface, #faf6f3);
}

.users-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #efeae4;
  vertical-align: middle;
}

.users-table tbody tr:last-child td {
  border-bottom: 0;
}

.name-cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.you-pill {
  padding: 0.1rem 0.45rem;
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 999px;
  background: #f0ece8;
  color: var(--color-text-secondary, #363636);
}

.col-actions {
  text-align: right;
  white-space: nowrap;
}

.action-group {
  display: inline-flex;
  gap: 0.45rem;
}

.tbl-btn {
  padding: 0.4rem 0.75rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: 0.45rem;
  cursor: pointer;
}

.tbl-btn:hover:not(:disabled) {
  border-color: var(--color-primary-dark, #900c3f);
}

.tbl-btn.danger {
  color: var(--color-error, #b3261e);
  border-color: color-mix(in srgb, var(--color-error, #b3261e), transparent 45%);
}

.tbl-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
