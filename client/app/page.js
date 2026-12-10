"use client";

import { useState } from "react";
import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import WhatIsSection from "@/components/landing/WhatIsSection";
import FeatureCardsRow from "@/components/landing/FeatureCardsRow";
import BackedBySection from "@/components/landing/BackedBySection";
import UseCasesSection from "@/components/landing/UseCasesSection";
import InteractiveDemoSection from "@/components/landing/InteractiveDemoSection";
import Footer from "@/components/landing/Footer";
import SearchModal from "@/components/landing/SearchModal";

export default function Home() {
  const [searchOpen, setSearchOpen] = useState(false);

  const scrollToDemo = () => {
    const el = document.getElementById("demo");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E0D7FA] selection:text-[#3B1F8C]">
      {/* Search Modal */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={(result) => {
          scrollToDemo();
        }}
      />

      {/* Floating Pill Navbar */}
      <Navbar
        onOpenSearch={() => setSearchOpen(true)}
        onOpenVerifier={scrollToDemo}
      />

      {/* Main Page Content */}
      <main className="flex-1 w-full">
        {/* Section 1: Hero Banner */}
        <HeroSection
          onOpenVerifier={scrollToDemo}
          onScrollToDemo={scrollToDemo}
        />

        {/* Section 2: What is SealChain? */}
        <WhatIsSection onOpenVerifier={scrollToDemo} />

        {/* Section 3: 3 Feature Cards Row */}
        <FeatureCardsRow />

        {/* Section 4: Social Proof / Backed By */}
        <BackedBySection />

        {/* Section 5: Use Cases + Pantheon Temple Card */}
        <UseCasesSection
          onOpenVerifier={scrollToDemo}
          onScrollToDemo={scrollToDemo}
        />

        {/* Section 6: Interactive Live Cryptographic Lab */}
        <InteractiveDemoSection />
      </main>

      {/* Footer */}
      <Footer
        onOpenVerifier={scrollToDemo}
        onScrollToDemo={scrollToDemo}
      />
    </div>
  );
}
