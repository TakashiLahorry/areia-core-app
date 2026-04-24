import { Link } from "react-router-dom";

export function Logo({ className = "", to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2 font-display font-bold tracking-tight ${className}`}>
      <span className="grid h-7 w-7 place-items-center rounded-md bg-foreground text-background text-[13px] font-black">
        C
      </span>
      <span className="text-[17px]">catalogo</span>
    </Link>
  );
}
