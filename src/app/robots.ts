import { headers } from "next/headers";
import { outclassRobots } from "@/lib/outclass/robots";
import { isOutclassHost } from "@/lib/outclass/routing";

export default async function robots() {
  return outclassRobots(isOutclassHost((await headers()).get("host")));
}
