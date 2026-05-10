import { CreateLicenseDto, License } from "@/types/license";
import { licenseProviderService } from "@/service/license-provider.service";
import { licenseService } from "@/service";
import { useStore } from "@/contexts/StoreContext";
import { digitsOnly } from "@/lib/brazil-contact";
import { isPastLicenseExpirationCalendarDay } from "@/lib/license-dates";
import { toast } from "sonner";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

interface LicenseContextType {
  license: License | null;
  isLoading: boolean;
  isActivationLoading: boolean;
  isValid: boolean;
  invalidReason: string | null;
  /** Mensagem para o gate: remota, expiração local ou licença inativa. */
  licenseBlockedReason: string | null;
  validateNow: () => Promise<boolean>;
  activate: (activationCode: string) => Promise<boolean>;
  hasFeature: (feature: keyof NonNullable<License["features"]>) => boolean;
}

const LicenseContext = createContext<LicenseContextType | undefined>(undefined);

const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_VALIDATION_HOUR = 3;

const toDailyHour = (value: unknown): number => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 23) {
    return DEFAULT_VALIDATION_HOUR;
  }
  return parsed;
};

const mapLicenseToUpsertPayload = (license: License): CreateLicenseDto => ({
  licenseType: license.licenseType,
  activationUsed: license.activationUsed,
  features: license.features,
  startDate: license.startDate,
  expirationDate: license.expirationDate,
  extraDays: license.extraDays,
  activatedAt: license.activatedAt,
  active: license.active,
});

type TenantLicenseRelation = {
  license?: License | null;
  licenses?: License[];
};

export function LicenseProvider({ children }: { children: React.ReactNode }) {
  const { store } = useStore();
  const [license, setLicense] = useState<License | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isActivationLoading, setIsActivationLoading] = useState(false);
  const [invalidReason, setInvalidReason] = useState<string | null>(null);
  const [isRemotelyValid, setIsRemotelyValid] = useState(false);

  const storeTenantId = store?.tenant?.id;
  const storeDocument = store?.tenant?.document;

  useEffect(() => {
    setLicense(null);
    setInvalidReason(null);
    setIsRemotelyValid(false);
  }, [storeTenantId]);

  const pushUpsert = useCallback(
    async (payload: CreateLicenseDto) => {
      if (!storeTenantId) return;
      try {
        await licenseService.upsertLicense(storeTenantId, payload);
      } catch (error) {
        console.error("Erro ao sincronizar licença com API base:", error);
      }
    },
    [storeTenantId],
  );

  const validateNow = useCallback(async (): Promise<boolean> => {
    if (!storeDocument) return false;
    const documentNumbersOnly = digitsOnly(storeDocument);
    if (!documentNumbersOnly) return false;

    setIsLoading(true);
    try {
      const validation = await licenseProviderService.validateLicense(documentNumbersOnly);
      if (!validation.valid) {
        setLicense(null);
        setIsRemotelyValid(false);
        setInvalidReason(validation.reason ?? "Licença inválida ou inativa.");
        return false;
      }

      setIsRemotelyValid(true);
      setInvalidReason(null);
      if (license?.active) {
        await pushUpsert(mapLicenseToUpsertPayload(license));
      }
      return true;
    } catch (error) {
      console.error("Erro ao validar licença:", error);
      setLicense(null);
      setIsRemotelyValid(false);
      setInvalidReason("Não foi possível validar a licença agora.");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [license, pushUpsert, storeDocument]);

  const activate = useCallback(
    async (activationCode: string): Promise<boolean> => {
      if (!storeDocument) {
        toast.error("Documento da loja não encontrado.");
        return false;
      }
      const normalizedCode = activationCode.trim().toUpperCase();
      if (!normalizedCode) {
        toast.error("Informe um código de ativação válido.");
        return false;
      }

      setIsActivationLoading(true);
      try {
        const activatedLicense = await licenseProviderService.activateLicense({
          activationCode: normalizedCode,
          document: storeDocument,
        });
        setLicense(activatedLicense);
        setIsRemotelyValid(true);
        setInvalidReason(null);
        await pushUpsert(mapLicenseToUpsertPayload(activatedLicense));
        toast.success("Licença ativada com sucesso.");
        return true;
      } catch (error) {
        console.error("Erro ao ativar licença:", error);
        toast.error("Falha ao ativar licença. Verifique o código informado.");
        return false;
      } finally {
        setIsActivationLoading(false);
      }
    },
    [pushUpsert, storeDocument],
  );

  useEffect(() => {
    if (!store?.id || !storeDocument) return;
    void validateNow();
  }, [store?.id, storeDocument, validateNow]);

  useEffect(() => {
    const tenantRelation = store?.tenant as unknown as TenantLicenseRelation | undefined;
    const relatedLicense =
      tenantRelation?.license ??
      (Array.isArray(tenantRelation?.licenses) ? tenantRelation?.licenses[0] : null);
    setLicense(relatedLicense ?? null);
  }, [store?.tenant, storeTenantId]);

  useEffect(() => {
    if (!store?.id || !storeDocument) return;

    const hour = toDailyHour(import.meta.env.VITE_LICENSE_VALIDATION_HOUR);
    const now = new Date();
    const nextRun = new Date(now);
    nextRun.setHours(hour, 0, 0, 0);
    if (nextRun.getTime() <= now.getTime()) {
      nextRun.setDate(nextRun.getDate() + 1);
    }
    const delay = nextRun.getTime() - now.getTime();

    let intervalId: number | null = null;
    const timeoutId = window.setTimeout(() => {
      void validateNow();
      intervalId = window.setInterval(() => {
        void validateNow();
      }, DAILY_INTERVAL_MS);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId != null) {
        window.clearInterval(intervalId);
      }
    };
  }, [store?.id, storeDocument, validateNow]);

  const isLocalLicenseOk = useMemo(() => {
    if (!license) return false;
    if (!license.active) return false;
    return !isPastLicenseExpirationCalendarDay(license);
  }, [license]);

  const isValid = isRemotelyValid && !invalidReason && isLocalLicenseOk;

  const licenseBlockedReason = useMemo(() => {
    if (invalidReason) return invalidReason;
    if (!license) return null;
    if (!license.active) return "Licença inativa.";
    if (isPastLicenseExpirationCalendarDay(license)) {
      return "O período da licença foi encerrado. Utilize um código de ativação ou renovação.";
    }
    return null;
  }, [invalidReason, license]);

  const hasFeature = useCallback(
    (feature: keyof NonNullable<License["features"]>) => {
      if (!isValid) return false;
      return !!license?.features?.[feature];
    },
    [isValid, license],
  );

  const value = useMemo(
    () => ({
      license,
      isLoading,
      isActivationLoading,
      isValid,
      invalidReason,
      licenseBlockedReason,
      validateNow,
      activate,
      hasFeature,
    }),
    [
      license,
      isLoading,
      isActivationLoading,
      isValid,
      invalidReason,
      licenseBlockedReason,
      validateNow,
      activate,
      hasFeature,
    ],
  );

  return <LicenseContext.Provider value={value}>{children}</LicenseContext.Provider>;
}

export function useLicense() {
  const context = useContext(LicenseContext);
  if (context === undefined) {
    throw new Error("useLicense must be used within a LicenseProvider");
  }
  return context;
}
