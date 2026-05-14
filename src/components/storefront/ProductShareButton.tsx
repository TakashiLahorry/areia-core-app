import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Props = {
  /** Caminho ou URL completa do produto na vitrine. */
  productUrl: string;
  productName: string;
  className?: string;
  size?: "sm" | "default";
  variant?: "outline" | "ghost";
};

function absoluteUrl(productUrl: string) {
  const u = productUrl.trim();
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${origin}${path}`;
}

export function ProductShareButton({
  productUrl,
  productName,
  className,
  size = "sm",
  variant = "outline",
}: Props) {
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

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={`gap-2 ${className ?? ""}`}
      onClick={() => void share()}
    >
      <Share2 className="h-4 w-4 shrink-0" />
      Compartilhar
    </Button>
  );
}
