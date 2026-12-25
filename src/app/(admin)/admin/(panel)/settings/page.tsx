import { SettingsForm } from "@/components/admin/SettingsForm";
import { getDb } from "@/lib/db/client";
import { loadSettings } from "@/lib/db/public";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const settings = await loadSettings(getDb());
  return (
    <>
      <h1 className="mb-6 text-3xl">Configurações</h1>
      <SettingsForm initial={settings} />
    </>
  );
}
