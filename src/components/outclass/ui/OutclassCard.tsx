import type { ComponentProps } from "react";

export function OutclassCard({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`oc-card ${className}`} />;
}
