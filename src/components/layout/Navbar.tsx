"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { navItems } from "@/data/siteMetadata";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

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

  // Handle Escape key to close mobile menu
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

          {/* Desktop Navigation Links (unchanged, 7 items centered vertically in one horizontal row) */}
          <nav className="hidden lg:flex items-center space-x-7 xl:space-x-8" aria-label="Desktop Navigation">
            {navItems.map((item) => {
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

      {/* Mobile & Tablet Slide-in Navigation Panel */}
      {/* 1. Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* 2. Slide-in Drawer Panel */}
      <div
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[360px] md:w-[400px] bg-white shadow-2xl flex flex-col justify-between overflow-y-auto lg:hidden transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F0EBE5]">
          <div onClick={() => setIsOpen(false)}>
            <Logo size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 rounded-full border border-primary text-primary hover:bg-primary/10 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5 stroke-[2.2]" />
          </button>
        </div>

        {/* Panel Navigation Items */}
        <div className="px-5 py-6 flex-1 flex flex-col">
          <nav className="flex flex-col space-y-1.5" aria-label="Mobile Navigation Links">
            {navItems.map((item) => {
              const isActive = checkIsActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 sm:py-3.5 rounded-xl text-base sm:text-[17px] font-sans tracking-wide transition-all duration-200 ${
                    isActive
                      ? "bg-[#F4F2F0] text-primary font-semibold shadow-xs"
                      : "text-charcoal font-medium hover:text-primary hover:bg-[#F4F2F0]/60 active:bg-[#F4F2F0]"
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

          {/* Thin Divider below navigation links */}
          <div className="my-6 border-t border-[#F0EBE5]" />

          {/* Association Branding Info */}
          <div className="px-4 text-xs text-charcoal-muted leading-relaxed space-y-1">
            <p className="font-semibold text-charcoal font-serif">Spectrum Art Association</p>
            <p>Estd. 2060 B.S. • Kathmandu, Nepal</p>
            <p className="text-[11px] text-charcoal-subtle">Registered with DAO Kathmandu</p>
          </div>
        </div>

        {/* Panel Footer */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-t border-[#F0EBE5] text-center">
          <p className="text-[11px] text-charcoal-muted uppercase tracking-widest font-medium">
            Celebrating Art, Culture &amp; Expression
          </p>
        </div>
      </div>
    </header>
  );
}
