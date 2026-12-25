import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { ThemePicker } from "@/core/ui/components/ThemePicker";
import { DecorSwitch } from "@/core/decor/Ornaments";
import { parseTheme, THEME_COOKIE } from "@/core/ui/theme";
import { SettingsHead } from "../SettingsRow";

export const metadata: Metadata = { title: "Apparence" };

export default async function AppearancePage() {
  return (
    <Container size="sm">
      <SettingsHead title="Apparence">Retenue sur cet appareil.</SettingsHead>
      <Card className="mt-6 p-5">
        <ThemePicker initial={parseTheme((await cookies()).get(THEME_COOKIE)?.value)} />
      </Card>
      <Card className="mt-4 p-5">
        <DecorSwitch />
      </Card>
    </Container>
  );
}
