import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { buildServiceWorkerSource } from './src/lib/pwa.ts'

function collectDistFiles(dir: string, rootDir = dir): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectDistFiles(fullPath, rootDir))
    } else if (entry.isFile()) {
      const rel = relative(rootDir, fullPath).replaceAll('\\', '/')
      if (rel !== 'sw.js' && !rel.endsWith('.map')) {
        files.push(rel)
      }
    }
  }
  return files.sort()
}

function toraPwaPlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'tora-pwa-sw',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir || 'dist'
    },
    closeBundle() {
      const files = collectDistFiles(outDir)
      const hash = createHash('sha256')
      for (const rel of files) {
        hash.update(rel)
        hash.update(readFileSync(join(outDir, rel)))
      }
      const version = hash.digest('hex').slice(0, 12)
      const precacheUrls = files.map((rel) => `./${rel}`)
      const swContent = buildServiceWorkerSource(version, precacheUrls)
      writeFileSync(join(outDir, 'sw.js'), swContent, 'utf-8')
    },
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/TORA/' : '/',
  plugins: [react(), tailwindcss(), toraPwaPlugin()],
}))
