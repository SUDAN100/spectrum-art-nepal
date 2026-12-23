"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, Mail } from "lucide-react";
import { Logo } from "./Logo";
import { navItems as defaultNavItems } from "@/data/siteMetadata";
import { organizationInfo } from "@/data/organization";
import type { NavItem } from "@/types";
import type { SiteConfig } from "@/lib/cms-data";

export function Navbar({
  items,
  siteConfig,
}: {
  items?: NavItem[];
  siteConfig?: SiteConfig;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const activeNavItems = items && items.length > 0 ? items : defaultNavItems;
  const phones = siteConfig?.phones ?? organizationInfo.contact.phones;
  const email = siteConfig?.email ?? organizationInfo.contact.emailPlaceholder;
  const orgName = siteConfig?.organizationName ?? organizationInfo.name;
  const regNo = siteConfig?.registrationNumber ?? organizationInfo.registrationNumber;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Close menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const checkIsActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-charcoal-border/30 py-3"
            : "bg-white/90 backdrop-blur-sm border-b border-charcoal-border/20 py-4 lg:py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center">
              <Logo size="md" />
            </div>

            {/* Desktop Navigation Links (Unchanged - 7 items centered vertically in one horizontal row) */}
            <nav className="hidden lg:flex items-center space-x-7 xl:space-x-8" aria-label="Main Navigation">
              {activeNavItems.map((item) => {
                const isActive = checkIsActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative text-[15px] tracking-wide transition-colors duration-200 py-1 ${
                      isActive
                        ? "text-primary font-semibold"
                        : "text-charcoal font-medium hover:text-primary"
                    }`}
                  >
                    <span className="relative">
                      {item.name}
                      {isActive ? (
                        <span className="absolute -bottom-1.5 left-0 w-full h-[2px] bg-primary rounded-full animate-fadeIn" />
                      ) : (
                        <span className="absolute -bottom-1.5 left-0 w-0 h-[2px] bg-primary/40 rounded-full transition-all duration-300 group-hover:w-full" />
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Mobile & Tablet Hamburger Button */}
            <div className="flex lg:hidden items-center">
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="p-2.5 rounded-lg text-charcoal hover:text-primary hover:bg-[#F4F2F0] transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
                aria-expanded={isOpen}
                aria-controls="mobile-navigation"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Full-Width Mobile & Tablet Navigation Menu (activates below 1024px) */}
      <div
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
        className={`fixed inset-0 z-50 bg-white flex flex-col justify-between overflow-y-auto lg:hidden transition-all duration-300 ease-in-out ${
          isOpen
            ? "opacity-100 pointer-events-auto visible translate-y-0"
            : "opacity-0 pointer-events-none invisible -translate-y-2"
        }`}
      >
        {/* Header inside open menu: Spectrum Logo left, Close (X) button right */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-charcoal-border/20 py-4 sm:py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
            <div onClick={() => setIsOpen(false)}>
              <Logo size="md" />
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-10 h-10 rounded-full border border-primary text-primary hover:bg-primary/10 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-95"
              aria-label="Close Navigation Menu"
            >
              <X className="w-5 h-5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Content area: Links and Bottom Contact Section */}
        <div className="flex-1 flex flex-col justify-between max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 w-full">
          {/* Vertical Navigation Links */}
          <nav className="flex flex-col space-y-2" aria-label="Mobile Navigation Links">
            {activeNavItems.map((item) => {
              const isActive = checkIsActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-between py-3.5 px-4 rounded-xl text-lg font-sans tracking-wide transition-all duration-200 border-l-4 ${
                    isActive
                      ? "bg-[#F4F2F0] text-primary font-semibold border-primary shadow-xs"
                      : "text-charcoal font-medium border-transparent hover:text-primary hover:bg-[#F4F2F0]/60 active:bg-[#F4F2F0]"
                  }`}
                >
                  <span>{item.name}</span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Bottom Contact Section */}
          <div className="pt-8 mt-6">
            {/* Thin Horizontal Divider */}
            <div className="border-t border-charcoal-border/20 mb-6" />

            {/* Prominent Full-Width Rounded Pill Button */}
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className="w-full inline-flex items-center justify-center py-3.5 px-6 rounded-full bg-primary text-white font-medium text-base tracking-wide shadow-sm hover:bg-primary-hover active:scale-[0.99] transition-all duration-200"
            >
              Contact Us
            </Link>

            {/* Official Contact Details */}
            <div className="mt-5 flex flex-col items-center gap-2 text-xs text-charcoal-muted">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                {phones.map((num) => (
                  <a
                    key={num}
                    href={`tel:+977${num.replace(/[^0-9]/g, "")}`}
                    onClick={() => setIsOpen(false)}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{num}</span>
                  </a>
                ))}
              </div>
              <a
                href={`mailto:${email}`}
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center gap-1.5 hover:text-primary transition-colors break-all"
              >
                <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{email}</span>
              </a>
            </div>

            {/* Organization Tagline & Legal Registration */}
            <div className="text-center mt-4 space-y-1">
              <p className="text-xs text-charcoal-muted font-medium">
                {orgName} • Regd. No. {regNo}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
