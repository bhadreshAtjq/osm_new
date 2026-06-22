"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

interface AdminSidebarProps {
  userName: string;
  userEmail: string;
}

export function AdminSidebar({ userName, userEmail }: AdminSidebarProps) {
  const pathname = usePathname();

  const links = [
    { href: "/admin/papers", label: "Papers" },
    { href: "/admin/papers/new", label: "Create paper" },
  ];

  return (
    <aside className="flex h-full w-[220px] flex-col border-r border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <Link href="/admin/papers" className="text-lg font-semibold tracking-tight text-black">
          OSM
        </Link>
        <p className="text-xs text-gray-400 mt-0.5">Admin</p>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== "/admin/papers/new" && pathname.startsWith(link.href) && link.href === "/admin/papers" && pathname !== "/admin/papers/new");
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`block px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-gray-100 text-black font-medium"
                  : "text-gray-600 hover:text-black hover:bg-gray-50"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-200 px-4 py-3">
        <p className="text-sm font-medium text-gray-800 truncate">{userName}</p>
        <p className="text-xs text-gray-400 truncate">{userEmail}</p>
        <button
          onClick={() => signOut({ callbackUrl: "/auth/login" })}
          className="mt-2 text-xs text-gray-500 hover:text-black transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
