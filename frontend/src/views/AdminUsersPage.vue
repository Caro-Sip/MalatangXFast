<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { User } from '@/types'
import { useAuthStore } from '@/stores/auth'
import {
  UserEmailExistsError,
  UserGuardError,
  useUsersStore,
} from '@/stores/usersStore'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import SubNav, { type SubNavLink } from '@/components/SubNav.vue'
import SearchField from '@/components/SearchField.vue'
import UserTable from '@/components/UserTable.vue'
import UserFormModal, { type UserFormValues } from '@/components/UserFormModal.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import InlineAlert from '@/components/InlineAlert.vue'
import BaseButton from '@/components/BaseButton.vue'

const ADMIN_LINKS: SubNavLink[] = [
  { label: 'Inventory', to: '/admin/inventory' },
  { label: 'Users', to: '/admin/users' },
  { label: 'Order queue', to: '/staff/orders' },
]

const auth = useAuthStore()
const usersStore = useUsersStore()

const searchTerm = ref('')
const formTarget = ref<null | 'new' | User>(null)
const deleteTarget = ref<User | null>(null)
const isSaving = ref(false)
const saveError = ref<string | null>(null)
const serverFieldErrors = ref<{ email?: string }>({})
const pageError = ref<string | null>(null)
const isDeleting = ref(false)
const busyIds = ref<Record<string, boolean>>({})

onMounted(() => {
  void usersStore.fetch()
})

const currentUserId = computed(() => auth.user?.id ?? null)

const adminCount = computed(
  () => usersStore.users.filter((u) => u.role === 'admin').length,
)

const visibleUsers = computed(() => {
  const q = searchTerm.value.trim().toLowerCase()
  if (!q) return usersStore.users
  return usersStore.users.filter(
    (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
  )
})

const modalUser = computed(() =>
  formTarget.value && formTarget.value !== 'new' ? formTarget.value : null,
)

function openCreate() {
  saveError.value = null
  serverFieldErrors.value = {}
  formTarget.value = 'new'
}

function openEdit(id: string | number) {
  const found = usersStore.users.find((u) => String(u.id) === String(id))
  if (!found) return
  saveError.value = null
  serverFieldErrors.value = {}
  formTarget.value = found
}

function closeModal() {
  if (isSaving.value) return
  formTarget.value = null
  saveError.value = null
  serverFieldErrors.value = {}
}

function promptDelete(id: string | number) {
  const found = usersStore.users.find((u) => String(u.id) === String(id))
  if (!found) return
  pageError.value = null
  deleteTarget.value = found
}

async function handleSave(values: UserFormValues) {
  isSaving.value = true
  saveError.value = null
  serverFieldErrors.value = {}

  try {
    if (formTarget.value === 'new') {
      await usersStore.create({
        name: values.name,
        email: values.email,
        phone: values.phone,
        role: values.role,
        password: values.password ?? '',
      })
    } else if (formTarget.value) {
      await usersStore.update(formTarget.value.id, values)
    }
    formTarget.value = null
  } catch (err: unknown) {
    if (err instanceof UserEmailExistsError) {
      serverFieldErrors.value = { email: err.message }
    } else if (err instanceof UserGuardError) {
      saveError.value = err.message
    } else {
      saveError.value = err instanceof Error ? err.message : 'Could not save user.'
    }
  } finally {
    isSaving.value = false
  }
}

async function confirmDelete() {
  if (!deleteTarget.value || isDeleting.value) return
  const targetId = deleteTarget.value.id
  isDeleting.value = true
  busyIds.value = { ...busyIds.value, [String(targetId)]: true }
  pageError.value = null

  try {
    await usersStore.remove(targetId, currentUserId.value)
    deleteTarget.value = null
  } catch (err: unknown) {
    pageError.value = err instanceof Error ? err.message : 'Could not delete user.'
    deleteTarget.value = null
  } finally {
    isDeleting.value = false
    const { [String(targetId)]: _, ...rest } = busyIds.value
    busyIds.value = rest
  }
}
</script>

<template>
  <DefaultLayout>
    <template #sub-nav>
      <SubNav :links="ADMIN_LINKS" />
    </template>

    <main class="page">
      <header class="top">
        <div>
          <h1 class="heading">User management</h1>
          <p class="tagline">
            {{ usersStore.users.length }} {{ usersStore.users.length === 1 ? 'account' : 'accounts' }} ·
            {{ adminCount }} {{ adminCount === 1 ? 'admin' : 'admins' }}
          </p>
        </div>

        <BaseButton @click="openCreate">+ Add user</BaseButton>
      </header>

      <InlineAlert v-if="pageError" :message="pageError" />

      <div class="toolbar">
        <SearchField
          v-model="searchTerm"
          label="Search users"
          placeholder="Search by name or email"
        />
      </div>

      <UserTable
        :users="visibleUsers"
        :current-user-id="currentUserId"
        :admin-count="adminCount"
        :busy-ids="busyIds"
        @edit="openEdit"
        @delete="promptDelete"
      />

      <UserFormModal
        :open="formTarget !== null"
        :user="modalUser"
        :loading="isSaving"
        :error="saveError"
        :server-field-errors="serverFieldErrors"
        @save="handleSave"
        @cancel="closeModal"
      />

      <ConfirmDialog
        :open="deleteTarget !== null"
        :title="`Delete ${deleteTarget?.name ?? 'user'}?`"
        message="This permanently removes the user account. Any past orders stay preserved for pickup history."
        confirm-label="Delete user"
        :loading="isDeleting"
        @confirm="confirmDelete"
        @cancel="deleteTarget = null"
      />
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 100rem;
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(2rem, 3.2vw, 2.6rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.tagline {
  margin: 0.15rem 0 0;
  color: var(--color-border-strong, #767676);
}

.toolbar {
  max-width: 24rem;
}
</style>
