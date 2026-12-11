/* eslint-disable nuxt/nuxt-config-keys-order */

import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'
import { defineNuxtConfig } from 'nuxt/config'
import glsl from 'vite-plugin-glsl'

// How long Cloudflare keeps each page. Pages render the same for everyone (the auth token lives in localStorage), so
// one cached copy can serve every visitor; Cloudflare's gamatrain.com cache rule skips dark-theme visitors and never
// stores 4xx/5xx. Only Cloudflare reads this header: browsers and Vercel still revalidate on every request. A route
// without it isn't cached. Each Cloudflare miss is a Vercel render, and most traffic is crawlers on content pages.
const edgeCache = seconds => ({
  headers: { 'Cloudflare-CDN-Cache-Control': `public, max-age=${seconds}, stale-while-revalidate=604800` },
})
const contentPage = edgeCache(86400)
// School pages change rarely and the sitemaps list ~600K of them, so crawlers render them more than anything else;
// a week at the edge lets repeat crawls hit the cache instead of a server render.
const schoolPage = edgeCache(604800)
const sitePage = edgeCache(14400)
const listPage = edgeCache(7200)
const notEdgeCached = { headers: { 'Cloudflare-CDN-Cache-Control': 'no-store' } }

export default defineNuxtConfig({
  runtimeConfig: {
    serverApiKey: process.env.SERVER_API_KEY, // Main Endpoint security
    ApiSecret: process.env.API_SECRET, // nuxt server side
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
    telegramGroupChatId: process.env.TELEGRAM_GROUP_ID,
    telegramChannelId: process.env.TELEGRAM_CHANNEL_ID,
    telegramApiSecret: process.env.TELEGRAM_API_SECRET,
    connectionStringMongoDB: process.env.CONNECTION_STRING_MONGODB,
    aiApiUrl: process.env.AI_API_URL,
    projectPayerVaultKey: process.env.PROJECT_PAYER_VAULT_KEY,
    public: {
      GOOGLE_ADSENSE: process.env.NUXT_GOOGLE_ADSENSE_ID,
      gtmId: process.env.NUXT_PUBLIC_GTM_ID,
      solanaRpcUrl: process.env.NUXT_SOLANA_RPC_URL,
      solanaNetwork: process.env.NUXT_SOLANA_NETWORK,
      solanaTokenMint: process.env.NUXT_SOLANA_TOKEN_MINT,
      randomCoinApiKey: process.env.NUXT_PUBLIC_RANDOM_COIN_API_KEY,
      recapchaSiteKey: process.env.NUXT_RECAPTCHA_SITE_KEY,
      baseUrl: process.env.NUXT_PROXY_BASE_URL,
      apiV2BaseUrl: process.env.NUXT_PROXY_API2_BASE_URL,
      BaseUrl2: process.env.NUXT_BASE_URL2,
      gamaedtechWalletAddress: process.env.NUXT_GAMAEDTECH_WALLET_ADDRESS,
      aiModelName: process.env.NUXT_PUBLIC_AI_MODEL_NAME,
      // Shows the light/dark switch in the header (always on in development).
      themeSwitch: process.env.NUXT_PUBLIC_THEME_SWITCH === 'true',
    },
  },

  // Modules
  modules: [
    'dayjs-nuxt',
    '@nuxt/eslint',
    '@nuxt/image',
    '@vite-pwa/nuxt',
    'nuxt-og-image',
    (_options, nuxt) => {
      nuxt.hooks.hook('vite:extendConfig', (config) => {
        config.plugins.push(
          vuetify({
            autoImport: true,
            defaultAssets: {
              font: false,
              icons: false,
            },
          }),
        )
      })
    },
  ],

  dayjs: {
    plugins: ['utc', 'relativeTime'],
  },

  site: {
    url: 'https://gamatrain.com/',
    name: 'Gamatrain',
  },

  // SSR configuration
  ssr: true,

  // Auto import components
  components: true,

  imports: {
    autoImport: true,
    dirs: ['composables/**'],
  },

  // Development modules
  devtools: { enabled: true },

  hooks: {
    // The Solana wallet code (plugins/solana.client.ts) loads only on /get-token and /governance, yet every page
    // prefetched it (~114 KB) and on a slow phone that competed with the page's own CSS. Don't prefetch it.
    'build:manifest'(manifest) {
      const seen = new Set()
      const skipPrefetch = (key) => {
        if (seen.has(key) || !manifest[key]) return
        seen.add(key)
        manifest[key].prefetch = false
        manifest[key].imports?.forEach(skipPrefetch)
      }
      Object.keys(manifest).filter(key => /solana|wallet-adapter/.test(key)).forEach(skipPrefetch)
    },
  },

  // Global page headers
  app: {
    head: {
      titleTemplate: '%s | Gamatrain',
      title:
        'GamaTrain: Smart K12 Learning with AI, Community, and Personalized Education',
      htmlAttrs: {
        lang: 'en',
      },
      meta: [
        { charset: 'utf-8' },
        { 'http-equiv': 'Content-Type' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1',
        },
        {
          name: 'description',
          content:
            'Discover GamaTrain, an innovative K12 learning platform transforming education with AI-powered instruction, a vibrant community, and personalized learning experiences.',
        },
        { name: 'format-detection', content: 'telephone=no' },
        {
          // The name under the icon on an iPhone home screen.
          name: 'apple-mobile-web-app-title',
          content: 'Gamatrain',
        },
        { name: 'theme-color', content: '#ffffff' },
        {
          property: 'og:title',
          content:
            'GamaTrain: Smart K12 Learning with AI, Community, and Personalized Education',
        },
        { property: 'og:site_name', content: 'GamaTrain' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        {
          // 'default', not 'black-translucent': the site doesn't pad its header for the status bar, so translucent put
          // the header under the clock and battery on an installed iPhone app.
          name: 'apple-mobile-web-app-status-bar-style',
          content: 'default',
        },
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        // `-dark` is the white G for dark browser UI, `-light` the dark G for light browser UI.
        { rel: 'icon', type: 'image/x-icon', href: '/favicon-dark.ico', media: '(prefers-color-scheme: dark)' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon-light.ico', media: '(prefers-color-scheme: light)' },
        // iOS fills the transparent background with black, so only the white G shows up.
        { rel: 'apple-touch-icon', href: '/apple-touch-icon-dark.png' },
        {
          rel: 'preload',
          as: 'style',
          href: '/assets/css/material-symbols.css',
        },
        {
          rel: 'stylesheet',
          href: '/assets/css/material-symbols.css',
        },
      ],
    },
  },

  // Global CSS
  // Icon fonts: modules/iconSubset.ts cuts both icon sets down to the icons the code uses in production builds.
  css: ['@/assets/scss/app.scss', '@/assets/css/gama6/styles.css', '@/assets/css/material-symbols-full.css'],

  experimental: {
    payloadExtraction: false,
    appManifest: false,
    // A deploy removes the previous build's chunks, so a page still on that build reloads instead of showing the error page.
    emitRouteChunkError: 'automatic-immediate',
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Gamatrain',
      short_name: 'Gamatrain',
      description:
        'Discover GamaTrain, an innovative K12 learning platform transforming education with AI-powered instruction, a vibrant community, and personalized learning experiences.',
      theme_color: '#ffffff',
      background_color: '#ffffff',
      display: 'standalone',
      // The app's identity for the browser: the same value it had before (the start URL), so installs stay the same app.
      id: '/',
      start_url: '/',
      scope: '/',
      icons: [
        {
          src: '/android-chrome-192x192-light.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: '/android-chrome-512x512-light.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        // Android crops installed app icons to its own shape; these keep the logo inside the safe zone on white,
        // instead of the transparent icon shrunk onto a white circle.
        {
          src: '/maskable-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: '/maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
      // Shown in Chrome's richer install dialog on phones. The same pictures as the Play listing.
      screenshots: [
        {
          src: '/pwa/screenshot-home.webp',
          sizes: '1080x1920',
          type: 'image/webp',
          form_factor: 'narrow',
          label: 'Learn with the GAMA board',
        },
        {
          src: '/pwa/screenshot-exams.webp',
          sizes: '1080x1920',
          type: 'image/webp',
          form_factor: 'narrow',
          label: 'Topical online exams',
        },
        {
          src: '/pwa/screenshot-schools.webp',
          sizes: '1080x1920',
          type: 'image/webp',
          form_factor: 'narrow',
          label: 'Find and compare schools',
        },
      ],
      launch_handler: {
        client_mode: 'focus-existing',
      },
      lang: 'en',
      orientation: 'any',
      categories: ['education'],
      dir: 'ltr',
      // The Play app is the same site: the browser may still offer to install the web app.
      prefer_related_applications: false,
      related_applications: [
        {
          platform: 'play',
          url: 'https://play.google.com/store/apps/details?id=com.gamatrain.app',
          id: 'com.gamatrain.app',
        },
      ],
      // No 'window-controls-overlay': it hid the desktop app's title bar and put the window buttons over the site's
      // header, which doesn't leave room for them.
    },
    workbox: {
      // Pages are never cached (caching them broke routing before); only the offline page is, so a navigation with no
      // network shows it instead of the browser's own error page.
      globPatterns: ['offline.html', 'maskable-192x192.png'],
      // No transform: the module's default one renames a precached .html file to its clean URL (offline.html becomes
      // /offline), which only a prerendered page answers. /offline is a 404, so the service worker failed to install.
      // Its other job, Nuxt's build manifests, doesn't apply: those are never precached.
      manifestTransforms: [],
      globIgnores: [
        '**/_payload.json',
        '_nuxt/builds/**/*.json',
        '**/node_modules/**/*',
      ],
      navigateFallback: undefined,
      runtimeCaching: [
        {
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkOnly',
          options: {
            precacheFallback: { fallbackURL: '/offline.html' },
          },
        },
      ],
    },
    devOptions: {
      enabled: false,
      type: 'module',
    },
  },

  // Build configuration
  build: {
    transpile: ['vuetify', 'vue-chartjs', 'defu', 'vue3-emoji-picker'],
  },

  routeRules: {
    // Rendered in the browser only, so a `noindex` meta tag never reaches a crawler: send it as a header.
    '/test-maker/**': { ssr: false, prerender: true, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/user/**': { ssr: false },
    '/admin/**': { ssr: false },
    '/payments/**': { ssr: false },
    // The 3D game reads `window` during setup, so it can only render in the browser.
    '/game/castle': { ssr: false },
    '/game/alpha': { ssr: false },
    '/school/**': schoolPage,
    '/paper/**': contentPage,
    '/test/**': contentPage,
    '/exam/**': contentPage,
    '/tutorial/**': contentPage,
    '/post/**': contentPage,
    '/': sitePage,
    '/about-us': sitePage,
    '/faq': sitePage,
    '/services': sitePage,
    '/contact-us': sitePage,
    '/leader-board': sitePage,
    '/governance': sitePage,
    '/search': listPage,
    '/search/**': listPage,
    '/school': listPage,
    '/school-service': { redirect: { to: '/school', statusCode: 301 } },
    // The test maker's first page was gama-api's albums, removed in 2026-12: it opens the teacher's exams.
    '/test-maker': { redirect: { to: '/user/exam', statusCode: 301 } },
    // Multimedia and Q&A were removed (2026-12): their old links go to the search.
    '/multimedia/**': { redirect: { to: '/search', statusCode: 301 } },
    '/qa/**': { redirect: { to: '/search', statusCode: 301 } },
    '/search/multimedia/**': { redirect: { to: '/search', statusCode: 301 } },
    '/search/forum/**': { redirect: { to: '/search', statusCode: 301 } },
    '/user/multimedia/**': { redirect: { to: '/user', statusCode: 301 } },
    '/user/question/**': { redirect: { to: '/user', statusCode: 301 } },
    '/post': listPage,
    '/teacher': listPage,
    // A form and exam sessions under the content paths.
    '/school/add/**': notEdgeCached,
    '/exam/start/**': notEdgeCached,
  },
  // Development server configuration
  devServer: {
    port: 3002,
  },
  compatibilityDate: '2024-04-03',

  // Vite configuration
  vite: {
    plugins: [glsl()],
    vue: {
      template: {
        transformAssetUrls,
      },
    },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replaceAll('\\', '/')

            if (/\/node_modules\/(?:vue|vue-router|@vue)\//.test(normalizedId))
              return 'vendor'
            // Only Vuetify's shared core (framework, composables, utilities, base styles). Its components and
            // their CSS stay with the pages that use them: with every component in this chunk, each page
            // loaded all of them (387 KB JS) and a 502 KB render-blocking vuetify.css.
            if (normalizedId.includes('/node_modules/vuetify/') && !/\/vuetify\/lib\/(?:components|labs)\//.test(normalizedId))
              return 'vuetify'
            if (/\/node_modules\/(?:vue-chartjs|chart\.js)\//.test(normalizedId))
              return 'charts'
            if (normalizedId.includes('/node_modules/@ckeditor/ckeditor5-vue/'))
              return 'ckeditor'
            // No manual chunk for pdfjs-dist: it's only imported by the lazy PdfPreviewDialog, so Rollup
            // already keeps it out of the shared bundle. A 'pdfjs' manual chunk pulled shared helpers
            // (ufo) into it, which made every page download the whole PDF library and its worker.
          },
        },
      },
    },
    define: {
      global: 'globalThis',
    },
  },

  // toast config
  toast: {
    position: 'top-center',
    duration: 3000,
    register: [
      // Register custom toasts
      {
        name: 'my-error',
        message: 'Oops...Something went wrong',
        options: {
          type: 'error',
        },
      },
    ],
  },
  nitro: {
    rollupConfig: {
      external: ['@solana/web3.js'],
    },
  },
})
