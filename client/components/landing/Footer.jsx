"use client";

import Link from "next/link";

export default function Footer({ onOpenVerifier, onScrollToDemo }) {
  return (
    <footer className="pt-16 pb-12 border-t border-[#ECEAF5] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#ECEAF5]">
          {/* Brand Info */}
          <div className="md:col-span-5 flex flex-col items-start">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex items-center justify-center w-7 h-7 text-[#0D0E22]">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                  <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                </svg>
              </span>
              <span className="text-xl font-bold tracking-tight text-[#0D0E22]">
                SealChain
              </span>
            </Link>

            <p className="mt-4 text-sm text-[#666882] max-w-sm leading-relaxed">
              Decentralized academic &amp; professional credential verification protocol.
              Anchored on EVM blockchains with zero student PII stored on-chain.
            </p>

            <div className="mt-5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-semibold text-[#4B4D66]">
                EVM Smart Contracts Active &middot; Direct RPC Verifiable
              </span>
            </div>
          </div>

          {/* Links Column 1: Portals & Tools */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <div className="text-xs font-bold text-[#0D0E22] uppercase tracking-wider">
              Portals & Tools
            </div>
            <Link
              href="/verify"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Document Verifier
            </Link>
            <Link
              href="/issuer"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Institutional Batch Issuer
            </Link>
            <Link
              href="/student"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Student Soulbound Vault
            </Link>
            <Link
              href="/tamper-demo"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Tamper Avalanche Lab
            </Link>
            <Link
              href="/analytics"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Merkle Gas Calculator
            </Link>
            <Link
              href="/admin"
              className="text-sm text-[#666882] hover:text-[#0D0E22] transition-colors"
            >
              Admin Console
            </Link>
          </div>

          {/* Links Column 2: Architecture & Standards */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <div className="text-xs font-bold text-[#0D0E22] uppercase tracking-wider">
              Standards & Engineering
            </div>
            <div className="text-sm text-[#666882]">
              <span className="font-semibold text-[#0D0E22]">ERC-5192:</span> Minimal Soulbound Tokens
            </div>
            <div className="text-sm text-[#666882]">
              <span className="font-semibold text-[#0D0E22]">O(1) Merkle Trees:</span> OpenZeppelin MerkleProof
            </div>
            <div className="text-sm text-[#666882]">
              <span className="font-semibold text-[#0D0E22]">Web Crypto API:</span> Client-side SHA-256
            </div>
            <div className="text-sm text-[#666882]">
              <span className="font-semibold text-[#0D0E22]">ERC-2771:</span> Gasless Meta-transactions
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7A7C95]">
          <div>
            &copy; 2026 SealChain. Academic Major Project by Talha. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={onOpenVerifier}
              className="hover:text-[#0D0E22] transition-colors font-semibold cursor-pointer"
            >
              Launch Verifier
            </button>
            <span className="text-zinc-300">&bull;</span>
            <span className="font-mono">All Rights Reserved</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
