import type { Metadata } from "next";
import { OutclassAuthForm, type OutclassAuthSearch } from "@/components/outclass/OutclassAuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default function OutclassLogin({ searchParams }: { searchParams: OutclassAuthSearch }) {
  return <OutclassAuthForm mode="login" searchParams={searchParams} />;
}
