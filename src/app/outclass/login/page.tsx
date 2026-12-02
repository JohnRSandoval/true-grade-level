import type { Metadata } from "next";
import { OutclassAuthForm, type OutclassAuthSearch } from "@/components/outclass/OutclassAuthForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function OutclassLogin({ searchParams }: { searchParams: OutclassAuthSearch }) {
  return <OutclassAuthForm searchParams={searchParams} />;
}
