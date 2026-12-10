"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";

export default function UseCasesSection({ onOpenVerifier, onScrollToDemo }) {
  return (
    <section id="use-cases" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 flex flex-col pt-4">
            <span className="text-xs sm:text-sm font-semibold text-[#8752E8] tracking-wide uppercase">
              SealChain In Action
            </span>

            <h2 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
              Use <span className="text-gradient-purple">Cases</span>
            </h2>

            <p className="mt-5 text-base sm:text-lg text-[#555773] leading-relaxed">
              SealChain offers a reliable protocol for universities, certification
              bodies, and employers seeking secure, mathematically provable
              credential integrity without relying on a central database.
            </p>

            {/* Stats Metrics List */}
            <div className="mt-10 space-y-6 pt-6 border-t border-[#ECEAF5]">
              <div className="group">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                  O(1) Batch
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#7A7C95] mt-0.5">
                  Constant On-Chain Anchoring (Single 32-byte Merkle root)
                </div>
              </div>

              <div className="group">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                  &gt; 99%
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#7A7C95] mt-0.5">
                  Gas Reduction vs Individual On-Chain Minting
                </div>
              </div>

              <div className="group">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                  Client-Side
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#7A7C95] mt-0.5">
                  Web Crypto SHA-256 Hashing &amp; Direct RPC Verification
                </div>
              </div>

              <div className="group">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                  Zero On-Chain PII
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#7A7C95] mt-0.5">
                  Raw student records are never written to public ledger state
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Tall White Card with Pantheon Temple Visual */}
          <div className="lg:col-span-7">
            <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EBE8F5] shadow-[0_20px_50px_-12px_rgba(25,20,55,0.06)] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-[0_28px_65px_-15px_rgba(25,20,55,0.1)]">
              {/* Card Content Top */}
              <div className="p-8 sm:p-12 pb-4">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                  Higher Education & Enterprise
                </h3>

                <p className="mt-4 text-sm sm:text-base text-[#555773] leading-relaxed max-w-xl">
                  Issue verifiable academic credentials backed by Ethereum and Polygon smart contracts,
                  allowing employers and background checkers to authenticate documents instantly without
                  intermediary fees.
                </p>

                <div className="mt-6">
                  <button
                    onClick={onScrollToDemo}
                    type="button"
                    className="group inline-flex items-center gap-2.5 text-sm sm:text-base font-semibold text-[#0D0E22] hover:text-[#6C47D9] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#F3EFFE] group-hover:bg-[#EBE2FC] text-[#6C47D9] flex items-center justify-center transition-colors">
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                    <span>Test Instant Verification</span>
                  </button>
                </div>
              </div>

              {/* Card Image Bottom: Pantheon Temple among Lavender Flowers */}
              <div className="relative w-full aspect-square sm:aspect-[1.3/1] max-h-[460px] overflow-hidden bg-gradient-to-b from-white to-[#F8F5FF] mt-4">
                <Image
                  src="/images/pantheon-temple.jpg"
                  alt="Classical Greek Pantheon Temple in Lilac Porcelain set in Lavender Flowers"
                  fill
                  className="object-cover object-center transform hover:scale-[1.02] transition-transform duration-700"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
