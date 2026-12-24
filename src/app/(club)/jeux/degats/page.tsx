import { redirect } from "next/navigation";

/** The damage counter now lives in « Combat », on its first tab: old links and bookmarks land there. */
export default function DegatsPage() {
  redirect("/jeux/combat");
}
