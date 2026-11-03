/**
 * Production build (default for `ng build`).
 * apiBaseUrl stays relative so the SPA talks to the API on the same origin
 * (behind the same reverse proxy that serves the static bundle).
 */
export const environment = {
  production: true,
  apiBaseUrl: 'https://section-hub.runasp.net',
};
