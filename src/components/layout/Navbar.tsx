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

  const checkIsActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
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

          {/* Desktop Navigation Links (7 items centered vertically in one horizontal row) */}
          <nav className="hidden lg:flex items-center space-x-7 xl:space-x-8" aria-label="Main Navigation">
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

          {/* Mobile Hamburger Menu Button */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-charcoal hover:text-primary hover:bg-secondary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
              aria-expanded={isOpen}
              aria-label="Toggle Navigation Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {isOpen && (
        <div className="fixed inset-0 top-[73px] z-40 bg-white/98 backdrop-blur-xl border-t border-charcoal-border/30 lg:hidden flex flex-col justify-between p-6 overflow-y-auto animate-fadeIn">
          <div className="space-y-4 pt-2">
            <p className="text-xs uppercase tracking-widest text-primary/70 font-semibold mb-2">
              Navigation
            </p>
            <nav className="flex flex-col space-y-2">
              {navItems.map((item) => {
                const isActive = checkIsActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between text-lg font-serif tracking-wide py-3 px-3.5 rounded-lg transition-colors ${
                      isActive
                        ? "bg-secondary text-primary font-bold"
                        : "text-charcoal hover:bg-secondary/60 hover:text-primary"
                    }`}
                  >
                    <span>{item.name}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-6 border-t border-charcoal-border/20 text-center">
            <p className="text-xs text-charcoal-muted">
              Spectrum Art Association • Estd. 2060 B.S.
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
