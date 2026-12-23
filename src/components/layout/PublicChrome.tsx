"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import type { NavItem } from "@/types";
import type { SiteConfig } from "@/lib/cms-data";

export function PublicChrome({
  navItems,
  siteConfig,
  children,
}: {
  navItems: NavItem[];
  siteConfig: SiteConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <Navbar items={navItems} siteConfig={siteConfig} />
      <main className="flex-1">{children}</main>
      <Footer siteConfig={siteConfig} />
    </>
  );
}
