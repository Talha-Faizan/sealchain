"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Menu, X, ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";

export default function Navbar({ onOpenSearch }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Verify", href: "/verify" },
    { label: "Institutions", href: "/issuer" },
    { label: "Student Vault", href: "/student" },
    { label: "Tamper Lab", href: "/tamper-demo" },
    { label: "Economics", href: "/analytics" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full px-4 sm:px-6 lg:px-8 pt-4 pb-2">
      <div className="max-w-7xl mx-auto">
        <div className="relative flex items-center justify-between h-14 sm:h-16 px-6 sm:px-8 rounded-full bg-white/80 backdrop-blur-md border border-[#EBE8F5] shadow-[0_4px_25px_rgba(20,15,45,0.04)] transition-all">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex items-center justify-center w-7 h-7 text-[#0D0E22] group-hover:scale-110 transition-transform">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
              </svg>
            </span>
            <span className="text-xl font-bold tracking-tight text-[#0D0E22]">
              SealChain
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#4B4D66]">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors hover:text-[#0D0E22] ${
                    isActive ? "text-[#6C47D9] font-bold" : ""
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            {/* Quick Search Button */}
            <button
              onClick={onOpenSearch}
              type="button"
              aria-label="Search certificates"
              className="p-2 text-[#4B4D66] hover:text-[#0D0E22] hover:bg-[#F2EFFC] rounded-full transition-colors"
              title="Search certificate hash or token ID"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Launch App / Verify Button */}
            <Link
              href="/verify"
              className="inline-flex items-center justify-center px-5 py-2 text-[13px] font-semibold text-white bg-[#0D0E22] hover:bg-[#1E1F3D] rounded-full transition-all shadow-[0_4px_14px_rgba(13,14,34,0.18)] hover:shadow-[0_6px_20px_rgba(13,14,34,0.25)] active:scale-95"
            >
              Verify Document
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              aria-label="Toggle Menu"
              className="lg:hidden p-2 text-[#4B4D66] hover:text-[#0D0E22] rounded-full"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 p-5 rounded-2xl bg-white/95 backdrop-blur-lg border border-[#EBE8F5] shadow-xl flex flex-col gap-3 animate-in fade-in">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#4B4D66] hover:text-[#0D0E22] py-1"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-zinc-100 flex flex-col gap-2">
              <Link
                href="/verify"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 text-center text-sm font-semibold text-white bg-[#0D0E22] rounded-full"
              >
                Open Document Verifier
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
