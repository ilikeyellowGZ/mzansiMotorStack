import { Link } from "react-router-dom";

export function Brand({
  to = "/",
  className = "",
  compact = false,
  children,
}: {
  to?: "/" | "/app" | "/demo";
  className?: string;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Link
      className={`brand ${className}`}
      to={to}
      aria-label={to !== "/" ? "MzansiMotorStack workspace" : "MzansiMotorStack home"}
    >
      {compact ? (
        <img className="brand-road-mark" src="/brand/mzansi-road-mark.png" alt="" width="32" height="32" />
      ) : (
        <img className="brand-wordmark" src="/brand/mzansi-motorstack-wordmark.png" alt="" width="180" height="60" />
      )}
      {children}
    </Link>
  );
}
