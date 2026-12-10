"use client";

import Image from "next/image";

export default function FeatureCardsRow() {
  return (
    <section id="benefits" className="py-8 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Card 1: Wide Card with Flower + Coin Render (Spans 6 cols / 50%) */}
          <div className="lg:col-span-6 relative rounded-[28px] sm:rounded-[36px] overflow-hidden bg-gradient-to-br from-[#DBE4F6] via-[#E2DCF8] to-[#EBDFF6] border border-[#D5D0F8] p-8 sm:p-10 flex flex-col justify-between min-h-[380px] sm:min-h-[420px] shadow-[0_12px_40px_-15px_rgba(40,25,75,0.06)] group">
            <div className="relative z-10 max-w-sm">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] tracking-tight">
                Credentials that grow
              </h3>
            </div>

            <div className="relative z-10 max-w-xs mt-auto pt-16">
              <p className="text-sm sm:text-base text-[#464867] font-medium leading-relaxed">
                Issue passive authenticity as your certificates are deployed into
                high-performing Polygon & Ethereum networks.
              </p>
            </div>

            {/* Visual: Flower and Silver Coin */}
            <div className="absolute right-0 bottom-0 w-1/2 sm:w-5/12 h-[80%] max-h-[320px] pointer-events-none select-none">
              <div className="relative w-full h-full">
                <Image
                  src="/images/flower-coin.jpg"
                  alt="Cryptographic coin with blooming purple coneflower"
                  fill
                  className="object-contain object-bottom-right transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 30vw"
                />
              </div>
            </div>

            {/* Sparkle icon at bottom */}
            <div className="absolute bottom-6 right-6 text-[#9F75FF]/70">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
              </svg>
            </div>
          </div>

          {/* Card 2: Deep Midnight Dark Card (~25% / 3 cols) */}
          <div className="lg:col-span-3 rounded-[28px] sm:rounded-[36px] bg-[#1D1E38] border border-white/5 p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[420px] shadow-[0_15px_45px_-10px_rgba(10,12,28,0.4)] hover:bg-[#222442] transition-colors">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                Always liquid,
                <br />
                always stable
              </h3>
            </div>

            <div className="mt-auto">
              <p className="text-sm text-[#A5A6C2] font-normal leading-relaxed">
                Stay fully tamper-resistant with instant access to on-chain proof
                – no centralized servers, lockups, or verification delays.
              </p>
            </div>
          </div>

          {/* Card 3: Deep Midnight Dark Card (~25% / 3 cols) */}
          <div className="lg:col-span-3 rounded-[28px] sm:rounded-[36px] bg-[#1D1E38] border border-white/5 p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[420px] shadow-[0_15px_45px_-10px_rgba(10,12,28,0.4)] hover:bg-[#222442] transition-colors">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                100%
                <br />
                hands - free
              </h3>
            </div>

            <div className="mt-auto">
              <p className="text-sm text-[#A5A6C2] font-normal leading-relaxed">
                No need to manage verification manually. SealChain Merkle roots
                and cryptographic salts work in the background for you.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
