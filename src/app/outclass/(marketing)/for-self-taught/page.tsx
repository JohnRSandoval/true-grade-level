import { PersonaFunnelTemplate } from "@/components/outclass/marketing/PersonaFunnelTemplate";
import { outclassMetadata } from "@/lib/outclass/marketing";
import { outclassPersonas } from "@/lib/outclass/personas";

const persona = "self-taught";
const { metaTitle: title, metaDescription: description, path } = outclassPersonas[persona];
export const metadata = outclassMetadata({ title, description, path });

export default function PersonaPage() {
  return <PersonaFunnelTemplate persona={persona} />;
}
