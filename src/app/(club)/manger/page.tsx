import { redirect } from "next/navigation";

/** « Manger » went (13/12/2026): its potlucks are in Se retrouver, its recipes in Partager. Old bookmarks land here. */
export default function Page() {
  redirect("/se-retrouver");
}
