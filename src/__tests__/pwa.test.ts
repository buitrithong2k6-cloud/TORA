import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildServiceWorkerSource,
  registerToraServiceWorker,
  TORA_CACHE_PREFIX,
} from '../lib/pwa.ts'

interface WebManifest {
  name: string
  short_name: string
  start_url: string
  scope: string
  display: string
  icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>
}

describe('PWA manifest, icons and service worker builder', () => {
  it('provides valid relative manifest.webmanifest and PNG icons for iOS & Android', () => {
    const manifestPath = resolve(process.cwd(), 'public/manifest.webmanifest')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as WebManifest

    expect(manifest.short_name).toBe('TORA')
    expect(manifest.start_url).toBe('./')
    expect(manifest.scope).toBe('./')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.map((i) => i.sizes)).toEqual([
      '192x192',
      '512x512',
      '512x512',
    ])
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true)

    for (const file of [
      'public/icon-192.png',
      'public/icon-512.png',
      'public/icon-maskable-512.png',
      'public/apple-touch-icon.png',
    ]) {
      const buf = readFileSync(resolve(process.cwd(), file))
      // Verify PNG signature bytes
      expect(buf.subarray(0, 4).toString('hex')).toBe('89504e47')
    }
  })

  it('generates Service Worker with versioned cache, SKIP_WAITING, same-origin guard and precache list', () => {
    const sw = buildServiceWorkerSource('abc12345', [
      './index.html',
      './assets/app.js',
      './manifest.webmanifest',
    ])

    expect(sw).toContain(`${TORA_CACHE_PREFIX}abc12345`)
    expect(sw).toContain('"./index.html"')
    expect(sw).toContain('"./assets/app.js"')
    expect(sw).toContain("event.data.type === 'SKIP_WAITING'")
    expect(sw).toContain('url.origin !== self.location.origin')
    expect(sw).toContain("request.method !== 'GET'")
  })

  it('skips registration safely outside production or without navigator.serviceWorker', () => {
    const cleanup = registerToraServiceWorker({ isProd: false })
    expect(typeof cleanup).toBe('function')
    cleanup()
  })
})
