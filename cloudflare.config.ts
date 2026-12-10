import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "general-enquiry",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-25",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),

      // Secrets: declared here, real values supplied locally via .dev.vars
      // and in production via `cf secret put` (or the dashboard) later.
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_CHAT_ID: bindings.secret(),

      // Native Cloudflare rate limiter — no database needed.
      // Allows 5 submissions per 60 seconds, per visitor IP.
      FORM_RATE_LIMITER: bindings.rateLimit({ 
        namespace: "1001",
        simple: {
          limit: 5,
          period: 60,
        },
      }),
    },
  }),
});  