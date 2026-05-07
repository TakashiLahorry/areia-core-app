/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SALES_WHATSAPP_NUMBER: string;
  readonly VITE_SUPPORT_WHATSAPP_NUMBER: string;
  readonly VITE_SUPPORT_EVOLUTION_INSTANCE_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
