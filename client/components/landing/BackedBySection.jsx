"use client";

export default function BackedBySection() {
  return (
    <section className="py-12 sm:py-16 border-y border-[#ECE8F7]/60 bg-white/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Text */}
          <div className="lg:col-span-4">
            <p className="text-xs sm:text-sm font-medium text-[#7A7C93] leading-snug">
              Built with open cryptographic standards & Web3 protocols.
            </p>
          </div>

          {/* Right Logos */}
          <div className="lg:col-span-8 flex flex-wrap items-center justify-between gap-6 sm:gap-8 opacity-80 grayscale hover:grayscale-0 transition-all duration-300">
            {/* Polygon */}
            <div className="flex items-center gap-2 text-[#18192E] font-bold text-sm tracking-wider">
              <svg className="w-5 h-5 text-[#8247E5]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16.5 12l-4.5 2.6v5.2l4.5-2.6V12zm-9 0L3 14.6v5.2l4.5-2.6V12zm4.5-7.8L7.5 6.8v5.2l4.5-2.6V4.2zm0 10.4L7.5 12l4.5-2.6 4.5 2.6-4.5 2.6z"/>
              </svg>
              <span>POLYGON</span>
            </div>

            {/* Ethereum */}
            <div className="flex items-center gap-1.5 text-[#18192E] font-semibold text-sm tracking-wide">
              <svg className="w-4 h-5 text-[#627EEA]" viewBox="0 0 256 417" fill="currentColor">
                <path d="M127.961 0l-2.795 9.5v275.668l2.795 2.79 127.962-75.638z" fillOpacity="0.6"/>
                <path d="M127.962 0L0 212.32l127.962 75.639V0z"/>
                <path d="M127.961 312.187l-1.575 1.92v98.199l1.575 4.6L256 236.587z" fillOpacity="0.6"/>
                <path d="M127.962 416.905v-104.72L0 236.585z"/>
              </svg>
              <span>ETHEREUM</span>
            </div>

            {/* OpenZeppelin */}
            <div className="flex items-center gap-1.5 text-[#18192E] font-bold text-sm tracking-tight">
              <span className="w-4 h-4 rounded-full bg-[#4E5EE4] inline-block"></span>
              <span>OPENZEPPELIN</span>
            </div>

            {/* IPFS */}
            <div className="flex items-center gap-1.5 text-[#18192E] font-bold text-sm tracking-wide">
              <span className="text-[#6ACAD1]">✦</span>
              <span>IPFS</span>
            </div>

            {/* W3C Verifiable Credentials */}
            <div className="flex items-center gap-1 text-[#18192E] font-extrabold text-sm tracking-tighter">
              <span>W3C</span>
              <span className="text-xs font-normal text-zinc-500">CREDENTIALS</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
