"use client";

import { api } from "@/lib/client/api";

export function LogoutButton() {
  return (
    <button
      type="button"
      className="retro hover:!text-wine"
      onClick={async () => {
        await api("/api/auth/logout", { method: "POST" }).catch(() => {});
        window.location.assign("/admin/login");
      }}
    >
      sair
    </button>
  );
}
