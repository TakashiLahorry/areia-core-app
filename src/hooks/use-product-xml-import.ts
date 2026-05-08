import { useCallback, useMemo, useState } from "react";
import { XMLParser } from "fast-xml-parser";
import { toast } from "sonner";
import { CreateProductDto } from "@/types/product";

type ImportResult = {
  success: boolean;
  total?: number;
  created: number;
  updated: number;
  skipped: number;
  errors: number;
};

type CreateManySummary = Omit<ImportResult, "total">;

type UseProductXmlImportParams = {
  onCreateMany: (items: CreateProductDto[]) => Promise<CreateManySummary>;
};

export type ParsedXmlProduct = {
  index: number;
  code: string;
  barcode: string;
  name: string;
  quantity: number;
  unitPrice: number;
  dto: CreateProductDto;
};

type NFeDet = {
  prod?: {
    cProd?: string;
    cEAN?: string;
    xProd?: string;
    NCM?: string;
    uCom?: string;
    qCom?: string | number;
    vUnCom?: string | number;
  };
};

type NFeEmit = {
  CNPJ?: string;
};

type ParseFileResult = {
  items: ParsedXmlProduct[];
  filename: string;
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  removeNSPrefix: true,
  parseTagValue: true,
  trimValues: true,
});

const emptyImportResult: ImportResult = {
  success: false,
  total: 0,
  created: 0,
  updated: 0,
  skipped: 0,
  errors: 0,
};

const toNumber = (value?: string | number): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;
  const normalized = value.replace(",", ".").trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toArray = <T>(input: T | T[] | null | undefined): T[] => {
  if (!input) return [];
  return Array.isArray(input) ? input : [input];
};

const normalizeEmpty = (value?: string): string | null => {
  const trimmed = String(value ?? "").trim();
  return trimmed ? trimmed : null;
};

const isValidEan = (value?: string): boolean => {
  const normalized = String(value ?? "").trim().toUpperCase();
  if (!normalized || normalized === "SEM GTIN") return false;
  if (!/^[0-9]{8}$|^[0-9]{12,14}$/.test(normalized)) return false;

  const digits = normalized.split("").map(Number);
  const checkDigit = digits[digits.length - 1];
  const body = digits.slice(0, -1);
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) {
    const fromRight = body.length - i;
    const weight = fromRight % 2 === 0 ? 3 : 1;
    sum += body[i] * weight;
  }
  const calculated = (10 - (sum % 10)) % 10;
  return calculated === checkDigit;
};

const buildBatchProducts = (xml: string): ParsedXmlProduct[] => {
  const parsed = parser.parse(xml) as {
    nfeProc?: { NFe?: { infNFe?: { det?: NFeDet | NFeDet[]; emit?: NFeEmit } } };
  };

  const infNFe = parsed?.nfeProc?.NFe?.infNFe;
  const det = infNFe?.det;
  const detItems = toArray(det);
  const supplierTaxId = normalizeEmpty(infNFe?.emit?.CNPJ);

  return detItems
    .map((item, index) => {
      const prod = item.prod;
      if (!prod?.xProd) return null;

      const code = String(prod.cProd || "").trim();
      const ean = normalizeEmpty(prod.cEAN);
      const validEan = isValidEan(ean ?? undefined) ? ean : null;
      const barcode = String(validEan || prod.cEAN || prod.cProd || "").trim();
      const cleanBarcode =
        barcode.toUpperCase() === "SEM GTIN" ? code : barcode;
      const quantity = toNumber(prod.qCom);
      const unitPrice = toNumber(prod.vUnCom);

      const product: CreateProductDto = {
        category: "",
        name: String(prod.xProd).trim(),
        description: String(prod.xProd).trim(),
        barCode: cleanBarcode,
        ean: validEan,
        supplierTaxId,
        supplierProductCode: normalizeEmpty(prod.cProd),
        ncm: normalizeEmpty(prod.NCM),
        commercialUnit: normalizeEmpty(prod.uCom),
        normalizedName: null,
        fiscalFingerprint: null,
        price: unitPrice,
        stock: quantity,
        minimumStock: 0,
        active: true,
      };

      return {
        index: index + 1,
        code,
        barcode: cleanBarcode,
        name: product.name ?? "",
        quantity,
        unitPrice,
        dto: product,
      };
    })
    .filter((item): item is ParsedXmlProduct => !!item);
};

export const useProductXmlImport = ({ onCreateMany }: UseProductXmlImportParams) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [lastImportedCount, setLastImportedCount] = useState(0);
  const [lastImportResult, setLastImportResult] = useState<ImportResult>(emptyImportResult);
  const [previewItems, setPreviewItems] = useState<ParsedXmlProduct[]>([]);
  const [previewFilename, setPreviewFilename] = useState("");

  const parseFile = useCallback(async (file: File): Promise<ParseFileResult | null> => {
    if (!file.name.toLowerCase().endsWith(".xml")) {
      toast.error("Selecione um arquivo XML válido.");
      return null;
    }

    setIsParsing(true);
    try {
      const xml = await file.text();
      const items = buildBatchProducts(xml);
      if (!items.length) {
        toast.error("Nenhum produto encontrado em det.prod no XML.");
        setPreviewItems([]);
        setPreviewFilename("");
        return null;
      }
      setPreviewItems(items);
      setPreviewFilename(file.name);
      toast.success(`${items.length} item(ns) carregado(s) para pré-visualização.`);
      return { items, filename: file.name };
    } catch (error) {
      console.error(error);
      toast.error("Erro ao processar XML.");
      return null;
    } finally {
      setIsParsing(false);
    }
  }, []);

  const importPreview = useCallback(async (): Promise<ImportResult> => {
    if (!previewItems.length) {
      toast.error("Carregue um XML para importar.");
      return { success: false, total: 0, created: 0, updated: 0, skipped: 0, errors: 0 };
    }

    setIsImporting(true);
    try {
      const result = await onCreateMany(previewItems.map((item) => item.dto));
      setLastImportResult(result);
      if (result.success) {
        setLastImportedCount(previewItems.length);
        setPreviewItems([]);
        setPreviewFilename("");
      }
      return { ...result, total: previewItems.length };
    } finally {
      setIsImporting(false);
    }
  }, [onCreateMany, previewItems]);

  const clearPreview = useCallback(() => {
    setPreviewItems([]);
    setPreviewFilename("");
  }, []);

  const updatePreviewDescription = useCallback((index: number, description: string) => {
    setPreviewItems((prev) =>
      prev.map((item) =>
        item.index === index
          ? {
              ...item,
              dto: {
                ...item.dto,
                description,
              },
            }
          : item,
      ),
    );
  }, []);

  const updatePreviewName = useCallback((index: number, name: string) => {
    setPreviewItems((prev) =>
      prev.map((item) =>
        item.index === index
          ? {
              ...item,
              name,
              dto: {
                ...item.dto,
                name,
              },
            }
          : item,
      ),
    );
  }, []);

  const importFromFile = useCallback(
    async (file: File): Promise<ImportResult> => {
      if (!file.name.toLowerCase().endsWith(".xml")) {
        toast.error("Selecione um arquivo XML válido.");
        return { success: false, total: 0, created: 0, updated: 0, skipped: 0, errors: 0 };
      }

      const parsed = await parseFile(file);
      if (!parsed) {
        return { success: false, total: 0, created: 0, updated: 0, skipped: 0, errors: 0 };
      }
      return importPreview();
    },
    [importPreview, parseFile],
  );

  return useMemo(
    () => ({
      isDragging,
      isImporting,
      isParsing,
      lastImportedCount,
      lastImportResult,
      previewItems,
      previewFilename,
      setIsDragging,
      parseFile,
      importPreview,
      clearPreview,
      updatePreviewName,
      updatePreviewDescription,
      importFromFile,
    }),
    [
      isDragging,
      isImporting,
      isParsing,
      lastImportedCount,
      lastImportResult,
      previewItems,
      previewFilename,
      parseFile,
      importPreview,
      clearPreview,
      updatePreviewName,
      updatePreviewDescription,
      importFromFile,
    ],
  );
};
