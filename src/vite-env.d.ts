/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_LICENSE_VALIDATION_HOUR: string;
  readonly VITE_SALES_WHATSAPP_NUMBER: string;
  readonly VITE_SUPPORT_WHATSAPP_NUMBER: string;
  readonly VITE_ORDER_WHATSAPP_NUMBER: string;
  readonly VITE_SUPPORT_EMAIL: string;
  readonly VITE_SUPPORT_PHONE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
