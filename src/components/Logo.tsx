import { Link } from "react-router-dom";

export function Logo({ className = "", to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center font-display font-bold tracking-tight ${className}`}>
      <span className="text-[20px]">
        Areia<span className="text-red-500">.</span>
      </span>
    </Link>
  );
}
