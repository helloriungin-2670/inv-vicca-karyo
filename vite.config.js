import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const DEFAULT_SITE_URL = 'https://inv-vicca-karyo.vercel.app'

function resolveSiteUrl() {
  const custom = process.env.VITE_SITE_URL?.trim()
  if (custom) return custom.replace(/\/+$/, '')

  const host =
    process.env.VERCEL_ENV === 'preview'
      ? process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL

  if (host) return `https://${host.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
  return DEFAULT_SITE_URL
}

function ogAbsoluteUrlsPlugin() {
  return {
    name: 'og-absolute-urls',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const siteUrl = resolveSiteUrl()
        if (siteUrl === DEFAULT_SITE_URL) return html
        return html.replaceAll(DEFAULT_SITE_URL, siteUrl)
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), ogAbsoluteUrlsPlugin()],
})
