/**
 * Hizmet kartları ve ihtiyaç seçicinin fiyat talep formuyla konuşmasını sağlar.
 * Hiçbir veri dışarı gönderilmez; yalnızca DOM üzerinde çalışır.
 */

export const prefersReduced = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

let liveRegion: HTMLElement | null = null

function announce(message: string): void {
  if (!liveRegion) {
    liveRegion = document.getElementById('form-duyuru')
  }
  if (!liveRegion) return
  liveRegion.textContent = ''
  window.setTimeout(() => {
    if (liveRegion) liveRegion.textContent = message
  }, 60)
}

export interface PushOptions {
  service?: string
  areas?: string[]
  scroll?: boolean
  message?: string
}

export function pushToForm({ service, areas, scroll = true, message }: PushOptions): void {
  const form = document.getElementById('fiyat-formu') as HTMLFormElement | null
  if (!form) return

  if (service) {
    const select = form.querySelector<HTMLSelectElement>('#f-hizmet')
    if (select) {
      const match = [...select.options].find((o) => o.value === service)
      if (match) {
        select.value = service
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }
  }

  if (areas?.length) {
    form.querySelectorAll<HTMLInputElement>('input[name="bolge"]').forEach((cb) => {
      if (areas.includes(cb.value)) cb.checked = true
    })
    form.dispatchEvent(new Event('change', { bubbles: true }))
  }

  if (message) announce(message)

  if (scroll) {
    const target = document.getElementById('fiyat-talebi')
    target?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
    window.setTimeout(
      () => {
        const first = form.querySelector<HTMLInputElement>('#f-marka')
        first?.focus({ preventScroll: true })
      },
      prefersReduced() ? 0 : 620,
    )
  }
}

/** Belirli bir uygulama kartını görsel olarak öne çıkarır. */
export function highlightApplication(id: string): void {
  document.querySelectorAll<HTMLElement>('[data-app-card]').forEach((el) => {
    el.classList.toggle('is-suggested', el.dataset.appCard === id)
  })
}
