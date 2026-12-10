"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function WhatIsSection({ onOpenVerifier }) {
  return (
    <section id="protocol" className="py-12 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          {/* Left Column */}
          <div className="lg:col-span-5 flex flex-col items-start">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22] leading-[1.15]">
              What is <span className="text-gradient-purple">SealChain?</span>
            </h2>

            <div className="mt-6 sm:mt-8">
              <button
                onClick={onOpenVerifier}
                type="button"
                className="inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#0D0E22] hover:bg-[#1E1F3D] rounded-full transition-all shadow-[0_4px_16px_rgba(13,14,34,0.18)] hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span>Explore now</span>
              </button>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7">
            <p className="text-xl sm:text-2xl lg:text-[28px] font-medium text-[#484A65] leading-relaxed tracking-tight">
              SealChain is a trustless, zero-knowledge credential network that helps your
              institutional credentials endure with mathematical certainty while keeping
              all student identities strictly private off-chain.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
