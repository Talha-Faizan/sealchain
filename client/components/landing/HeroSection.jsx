"use client";

import Image from "next/image";
import { ArrowRight, Sparkles, ShieldCheck } from "lucide-react";

export default function HeroSection({ onOpenVerifier, onScrollToDemo }) {
  return (
    <section className="relative pt-8 sm:pt-14 pb-16 sm:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center">
        {/* Top 4-pointed Sparkle Icon */}
        <div className="mb-5 sm:mb-6 flex items-center justify-center text-[#0D0E22] animate-sparkle">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 sm:w-7 sm:h-7">
            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
          </svg>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[#0D0E22] leading-[1.1] max-w-4xl">
          Where Trust{" "}
          <span className="text-gradient-purple font-extrabold">Grows</span>
        </h1>

        {/* Subtitle */}
        <p className="mt-5 sm:mt-6 text-base sm:text-lg lg:text-xl text-[#585973] max-w-2xl font-normal leading-relaxed">
          A programmable, utility-driven verification protocol designed for native
          trust accrual and seamless integration into higher education and Web3.
        </p>

        {/* Action Button */}
        <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={onOpenVerifier}
            type="button"
            className="inline-flex items-center gap-2 px-8 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#0D0E22] hover:bg-[#1E1F3D] rounded-full transition-all shadow-[0_4px_20px_rgba(13,14,34,0.2)] hover:shadow-[0_8px_25px_rgba(13,14,34,0.3)] hover:scale-[1.02] active:scale-95 cursor-pointer"
          >
            <span>Try it now</span>
          </button>
          <button
            onClick={onScrollToDemo}
            type="button"
            className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-medium text-[#444660] hover:text-[#0D0E22] bg-white/70 hover:bg-white rounded-full border border-[#ECEAF5] transition-all hover:scale-[1.01] active:scale-95"
          >
            <span>Explore Live Lab</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Visual Card (Lavender Field with Silver Cryptographic Coins) */}
        <div className="mt-12 sm:mt-16 w-full relative">
          <div className="relative mx-auto w-full rounded-[24px] sm:rounded-[36px] lg:rounded-[44px] overflow-hidden border border-[#E6E0F8] shadow-[0_20px_70px_-15px_rgba(40,25,80,0.12)] bg-[#F5F2FC]">
            <div className="relative aspect-[16/9] sm:aspect-[21/9] lg:aspect-[2.35/1] w-full">
              <Image
                src="/images/hero-banner.jpg"
                alt="SealChain Dreamscape — Cryptographic Coins Blooming in Lavender Meadows"
                fill
                priority
                className="object-cover object-center transform hover:scale-[1.01] transition-transform duration-1000"
                sizes="(max-width: 1280px) 100vw, 1280px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Bottom-right sparkle icon (matching reference image) */}
            <div className="absolute bottom-5 right-5 sm:bottom-8 sm:right-8 text-white/90 drop-shadow-md">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 sm:w-8 sm:h-8">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
