import Link from "next/link";
import { marketingPath } from "@/lib/outclass/marketing";
import "./signup-legal.css";

export function SignupLegalNotice() {
  return (
    <p className="oc-signup-legal">
      By continuing, you agree to the <Link href={marketingPath("/terms")} target="_blank" rel="noreferrer">Terms of Service</Link>
      {" "}and acknowledge the <Link href={marketingPath("/privacy")} target="_blank" rel="noreferrer">Privacy Policy</Link>.
    </p>
  );
}
