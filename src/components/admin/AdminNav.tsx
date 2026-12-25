"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "painel" },
  { href: "/admin/posts", label: "publicações" },
  { href: "/admin/posts/new", label: "+ nova" },
  { href: "/admin/media", label: "mídia" },
  { href: "/admin/settings", label: "configurações" },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : href === "/admin/posts" ? pathname === "/admin/posts" || /^\/admin\/posts\/(?!new)/.test(pathname) : pathname.startsWith(href);

  return (
    <nav aria-label="Painel">
      <ul className="flex flex-wrap gap-x-1 gap-y-1">
        {ITEMS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`block rounded-sm px-3 py-1.5 font-retro text-sm lowercase transition-colors ${
                isActive(item.href) ? "bg-blush text-wine" : "text-ink hover:bg-blush/50"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
