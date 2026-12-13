import type { Metadata } from "next";
import { PolePage } from "@/core/ui/components/PolePage";
import { poleById } from "@/core/ui/sections";
import { WhoHas } from "./WhoHas";

export const metadata: Metadata = { title: "Partager" };

export default function Page() {
  return (
    <PolePage
      pole="partager"
      groups={[
        { label: "Les objets", ids: ["pretotheque", "dons"] },
        { label: "À se transmettre", ids: ["bibliotheque", "recos", "recettes"] },
      ]}
    >
      <WhoHas color={poleById("partager").color} />
    </PolePage>
  );
}
