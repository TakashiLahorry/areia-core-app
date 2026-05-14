import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Props = {
  /** Caminho ou URL completa do produto na vitrine. */
  productUrl: string;
  productName: string;
  className?: string;
  /** Só ícone (ex.: cards do catálogo). */
  iconOnly?: boolean;
};

function absoluteUrl(productUrl: string) {
  const u = productUrl.trim();
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${origin}${path}`;
}

export function ProductShareButton({ productUrl, productName, className, iconOnly }: Props) {
  const share = async () => {
    const url = absoluteUrl(productUrl);
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: productName, text: productName, url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado para a área de transferência.");
    } catch {
      toast.error("Não foi possível copiar o link. Copie manualmente: " + url);
    }
  };

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="icon"
        title="Compartilhar produto"
        aria-label="Compartilhar produto"
        className={cn(
          "h-9 w-9 shrink-0 rounded-full border border-border/70 bg-background/90 text-foreground shadow-sm backdrop-blur-sm hover:bg-background",
          className,
        )}
        onClick={() => void share()}
      >
        <Share2 className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn("gap-2", className)}
      title="Compartilhar produto"
      onClick={() => void share()}
    >
      <Share2 className="h-4 w-4 shrink-0" />
      Compartilhar
    </Button>
  );
}
