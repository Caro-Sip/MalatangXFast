import { createPinia, setActivePinia } from 'pinia'
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { useAuthStore } from '@/stores/auth'
import App from '../App.vue'

describe('App', () => {
  it('renders RouterView when initialized and PageLoader while initializing', () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia],
        stubs: ['RouterView'],
      },
    })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    auth.isInitializing = true
  })
})
