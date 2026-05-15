import { Loader2 } from "lucide-react";

type Props = {
  show: boolean;
  text?: string;
  fullScreen?: boolean;
};

export default function BlockingLoadingOverlay({
  show,
  text = "Carregando, aguarde...",
  fullScreen = false,
}: Props) {
  if (!show) return null;

  return (
    <div
      className={`${
        fullScreen ? "fixed" : "absolute"
      } inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-[1px]`}
      aria-live="polite"
      aria-busy="true"
      role="status"
    >
      <div className="rounded-md border bg-background px-4 py-3 shadow-lg">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{text}</span>
        </div>
      </div>
    </div>
  );
}
