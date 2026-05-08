import { useRef } from "react";
import { Eye, FileUp, Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useProductXmlImport } from "@/hooks/use-product-xml-import";
import { CreateProductDto } from "@/types/product";
import { formatBRL } from "@/lib/format";

type ProductXmlImportProps = {
  onCreateMany: (items: CreateProductDto[]) => Promise<{
    success: boolean;
    created: number;
    updated: number;
    skipped: number;
    errors: number;
  }>;
  isLocked?: boolean;
};

export function ProductXmlImport({ onCreateMany, isLocked = false }: ProductXmlImportProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const xmlImport = useProductXmlImport({ onCreateMany });
  const isBusy = isLocked || xmlImport.isImporting || xmlImport.isParsing;

  const handleFile = async (file?: File | null) => {
    if (!file || isBusy) return;
    await xmlImport.parseFile(file);
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 className="font-semibold">Importar produtos via XML (NF-e)</h3>
        <p className="text-xs text-muted-foreground">
          Faça upload/arraste um XML e vamos mapear de <code>det.prod</code> para criar produtos em lote.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".xml,text/xml,application/xml"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isBusy) xmlImport.setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          xmlImport.setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          xmlImport.setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          void handleFile(file);
        }}
        className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${xmlImport.isDragging ? "border-primary bg-primary/5" : "border-border"
          } ${isBusy ? "opacity-70 cursor-not-allowed" : "cursor-pointer"}`}
        onClick={() => {
          if (!isBusy) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (isBusy) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
      >
        {isBusy ? (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Processando XML...
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-center">
              <FileUp className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm">Arraste o XML aqui ou clique para selecionar</p>
            <p className="text-xs text-muted-foreground">
              O parser trata NF com 1 item ou vários itens (<code>det</code> objeto/array).
            </p>
          </div>
        )}
      </div>

      <div className="rounded-md border border-border">
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-muted/30">
          <div className="text-xs text-muted-foreground">
            {xmlImport.previewItems.length
              ? `${xmlImport.previewItems.length} item(ns) em pré-visualização`
              : "Pré-visualização vazia"}
            {xmlImport.previewFilename ? ` • ${xmlImport.previewFilename}` : ""}
          </div>
          {xmlImport.previewItems.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={xmlImport.clearPreview}
              disabled={isBusy}
            >
              Limpar
            </Button>
          )}
        </div>
        {xmlImport.previewItems.length === 0 ? (
          <div className="px-3 py-6 text-sm text-muted-foreground text-center">
            <Eye className="h-4 w-4 inline-block mr-1.5" />
            Carregue um XML para revisar os itens antes de enviar.
          </div>
        ) : (
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2">Item</th>
                  <th className="text-left px-3 py-2">Produto</th>
                  <th className="text-left px-3 py-2">Descricao</th>
                  <th className="text-left px-3 py-2">Codigo</th>
                  <th className="text-right px-3 py-2">Qtd</th>
                  <th className="text-right px-3 py-2">Unit.</th>
                </tr>
              </thead>
              <tbody>
                {xmlImport.previewItems.map((item) => {
                  const minimumStock = Number(item.dto.minimumStock ?? 0);
                  const isLowStock = item.quantity <= minimumStock || item.quantity <= 0;

                  return (
                  <tr key={`${item.index}-${item.code}`} className="border-t border-border">
                    <td className="px-3 py-2">{item.index}</td>
                    <td className="px-3 py-2 min-w-[260px]">
                      <Input
                        value={item.dto.name ?? item.name}
                        onChange={(e) =>
                          xmlImport.updatePreviewName(item.index, e.target.value)
                        }
                        className="h-8 text-xs"
                        placeholder="Nome do produto"
                        disabled={isBusy}
                      />
                      <div className="text-[11px] text-muted-foreground">
                        GTIN: {item.barcode || "—"}
                      </div>
                      {isLowStock && (
                        <div className="mt-1">
                          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                            Estoque baixo
                          </Badge>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 min-w-[260px]">
                      <Input
                        value={item.dto.description ?? ""}
                        onChange={(e) =>
                          xmlImport.updatePreviewDescription(item.index, e.target.value)
                        }
                        className="h-8 text-xs"
                        placeholder="Descricao do produto"
                        disabled={isBusy}
                      />
                    </td>
                    <td className="px-3 py-2">{item.code || "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.quantity}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatBRL(item.unitPrice)}</td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {xmlImport.lastImportedCount
            ? `Ultima importacao: ${xmlImport.lastImportResult.created} criado(s), ${xmlImport.lastImportResult.updated} atualizado(s), ${xmlImport.lastImportResult.skipped} ignorado(s), ${xmlImport.lastImportResult.errors} erro(s).`
            : "Nenhuma importacao realizada ainda."}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
          >
            <UploadCloud className="h-3.5 w-3.5 mr-1.5" />
            Selecionar XML
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isBusy || xmlImport.previewItems.length === 0}
            onClick={() => void xmlImport.importPreview()}
          >
            {xmlImport.isImporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Importando...
              </>
            ) : (
              "Confirmar importacao"
            )}
          </Button>
        </div>
      </div>
    </section>
  );
}
