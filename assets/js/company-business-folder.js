(function () {
  'use strict'

  const folder = () => document.getElementById('web')
  const panel = () => document.getElementById('company-business-folder-panel')

  function close() {
    const element = panel()
    if (!element || element.hidden) return
    element.hidden = true
    element.setAttribute('aria-hidden', 'true')
    folder()?.setAttribute('aria-expanded', 'false')
  }

  function toggle(event) {
    event?.stopPropagation?.()
    const element = panel()
    const tile = folder()
    if (!element || !tile) return
    if (!element.hidden) {
      close()
      return
    }

    const rect = tile.getBoundingClientRect()
    const width = Math.min(360, window.innerWidth - 32)
    const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16))
    const estimatedHeight = 190
    const top = rect.bottom + estimatedHeight <= window.innerHeight - 16
      ? rect.bottom + 8
      : Math.max(16, rect.top - estimatedHeight - 8)
    element.style.left = `${left}px`
    element.style.top = `${top}px`
    element.hidden = false
    element.setAttribute('aria-hidden', 'false')
    tile.setAttribute('aria-expanded', 'true')
  }

  document.addEventListener('pointerdown', (event) => {
    const element = panel()
    if (!element || element.hidden) return
    if (element.contains(event.target) || folder()?.contains(event.target)) return
    close()
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close()
  })

  window.WebWindowsCompanyFolder = { close, toggle }
})()
