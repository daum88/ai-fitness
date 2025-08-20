/// <reference types="vite/client" />

declare global {
  interface Window {
    FB?: any;
  }
}

interface ImportMetaEnv {
  VITE_FACEBOOK_APP_ID?: string;
  VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  env: ImportMetaEnv;
}
