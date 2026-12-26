import type { Metadata } from "next";
import { PolePage } from "@/core/ui/components/PolePage";
import { poleById } from "@/core/ui/sections";
import { WhoHas } from "./WhoHas";

export const metadata: Metadata = { title: "Partager" };

export default function Page() {
  return (
    <PolePage pole="partager">
      <WhoHas color={poleById("partager").color} />
    </PolePage>
  );
}
