import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The SectionHub web app, wrapped. The app loads the built Angular bundle from
 * the device (webDir), so the SPA's own origin is capacitor://localhost on iOS
 * and https://localhost on Android - both are added to the API's CORS policy.
 *
 * The API stays the same origin it already is (https://section-hub.runasp.net),
 * so nothing about the web deployment changes.
 */
const config: CapacitorConfig = {
  appId: 'com.sectionhub.app',
  appName: 'SectionHub',
  webDir: 'dist/section-hub-front/browser',
  android: {
    // Cookies: the API's auth cookies are HttpOnly + SameSite=Lax, which a
    // WebView treats as cross-site from https://localhost. The API has to send
    // SameSite=None; Secure for these origins before login works here.
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
