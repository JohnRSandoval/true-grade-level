import type { Metadata } from "next";
import { OutclassAuthForm, type OutclassAuthSearch } from "@/components/outclass/OutclassAuthForm";

export const metadata: Metadata = { title: "Create an account" };

export default function OutclassOnboarding({ searchParams }: { searchParams: OutclassAuthSearch }) {
  return <OutclassAuthForm mode="signup" searchParams={searchParams} />;
}
