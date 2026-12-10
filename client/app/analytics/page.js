"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { TrendingDown, Zap, BarChart3, Database, Shield, Radio } from "lucide-react";
import { fetchPlatformStats, checkServerHealth } from "@/lib/api";

export default function AnalyticsPage() {
  const [certCount, setCertCount] = useState(1000);
  const [serverOnline, setServerOnline] = useState(false);
  const [platformStats, setPlatformStats] = useState({
    totalBatches: null,
    totalCertificatesAnchored: null,
    totalVerifications: null,
    activeInstitutions: null,
  });

  useEffect(() => {
    async function loadData() {
      const health = await checkServerHealth();
      if (health) setServerOnline(true);

      const stats = await fetchPlatformStats();
      if (stats?.stats) {
        setPlatformStats(stats.stats);
      }
    }
    loadData();
  }, []);

  // Measured on-chain benchmarks (Hardhat / EVM):
  // Single issuance = 105,570 gas per certificate
  // Merkle batch issuance = 145,324 gas flat for entire batch
  const SINGLE_CERT_GAS = 105570;
  const MERKLE_BATCH_GAS = 145324;

  const individualGas = certCount * SINGLE_CERT_GAS;
  const merkleGas = MERKLE_BATCH_GAS;
  const gasSavingsPercent = (((individualGas - merkleGas) / individualGas) * 100).toFixed(2);
  const polygonCostIndividual = ((individualGas * 30 * 1e-9) * 0.45).toFixed(2);
  const polygonCostMerkle = ((merkleGas * 30 * 1e-9) * 0.45).toFixed(4);

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <TrendingDown className="w-3.5 h-3.5" />
            Empirical Benchmark Economics
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            O(1) Merkle <span className="text-gradient-purple">Batch Economics</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#555773]">
            Explore empirical gas measurements from smart contract execution.
            SealChain compresses thousands of credential issuances into a single 32-byte Merkle root.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                serverOnline ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
              }`}
            ></span>
            <span className="text-xs font-mono text-[#7A7C95]">
              {serverOnline ? "Server Telemetry Connected" : "Telemetry Offline — Contract verification remains available"}
            </span>
          </div>
        </div>

        {/* Interactive Calculator */}
        <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)] mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#ECEAF5]">
            <div>
              <h2 className="text-xl font-bold text-[#0D0E22]">Dynamic Gas Comparison</h2>
              <p className="text-xs sm:text-sm text-[#7A7C95] mt-0.5">
                Adjust batch size to observe O(1) constant scaling vs O(N) linear bloat based on measured EVM gas.
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-[#6C47D9] font-mono">
                {certCount.toLocaleString()}
              </span>
              <span className="text-xs text-[#7A7C95] block">Certificates in Batch</span>
            </div>
          </div>

          {/* Slider */}
          <div className="py-6">
            <input
              type="range"
              min="10"
              max="10000"
              step="50"
              value={certCount}
              onChange={(e) => setCertCount(Number(e.target.value))}
              className="w-full accent-[#6C47D9] h-2.5 bg-[#EAE4F8] rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-xs text-[#7A7C95] font-mono mt-2">
              <span>10 certs</span>
              <span>2,500 certs</span>
              <span>5,000 certs</span>
              <span>10,000 certs</span>
            </div>
          </div>

          {/* Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            {/* O(N) Naive Mint */}
            <div className="p-6 rounded-[24px] bg-[#FAF9FD] border border-[#E3DCF8] flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-[#7A7C95] uppercase tracking-wider">
                  Linear On-Chain Mint (O(N))
                </span>
                <div className="text-3xl font-extrabold text-[#0D0E22] mt-2">
                  {individualGas.toLocaleString()}{" "}
                  <span className="text-sm font-normal text-[#7A7C95]">gas</span>
                </div>
                <div className="text-sm text-[#555773] mt-2 font-medium">
                  Cost at 30 gwei: ~${polygonCostIndividual} USD
                </div>
              </div>
              <div className="mt-6 text-xs text-[#7A7C95] border-t border-[#ECEAF5] pt-3">
                Requires {certCount.toLocaleString()} individual contract writes at 105,570 gas each.
              </div>
            </div>

            {/* O(1) Merkle Tree */}
            <div className="p-6 rounded-[24px] bg-[#1D1E38] text-white border border-white/10 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#9F75FF] uppercase tracking-wider">
                    SealChain Merkle Tree (O(1))
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#9F75FF]/20 text-[#C496FF]">
                    {gasSavingsPercent}% Savings
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-white mt-2">
                  {merkleGas.toLocaleString()}{" "}
                  <span className="text-sm font-normal text-[#A5A6C2]">gas (FLAT)</span>
                </div>
                <div className="text-sm text-[#A5A6C2] mt-2 font-medium">
                  Cost at 30 gwei: ~${polygonCostMerkle} USD total
                </div>
              </div>
              <div className="mt-6 text-xs text-[#A5A6C2] border-t border-white/10 pt-3">
                Single transaction anchoring 1 Merkle root with O(log N) verification proofs.
              </div>
            </div>
          </div>
        </div>

        {/* Live Platform Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="p-6 rounded-[24px] bg-white border border-[#EAE6F5] shadow-sm">
            <span className="text-xs text-[#7A7C95] font-semibold uppercase">Total Batches Anchored</span>
            <div className="text-2xl font-bold text-[#0D0E22] mt-1">
              {platformStats.totalBatches !== null ? `${platformStats.totalBatches} Batches` : "—"}
            </div>
            <span className="text-xs text-emerald-600 font-semibold mt-1 block">
              {platformStats.totalBatches !== null ? "Live database records" : "Telemetry DB pending"}
            </span>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-[#EAE6F5] shadow-sm">
            <span className="text-xs text-[#7A7C95] font-semibold uppercase">Certificates Anchored</span>
            <div className="text-2xl font-bold text-[#0D0E22] mt-1">
              {platformStats.totalCertificatesAnchored !== null
                ? platformStats.totalCertificatesAnchored.toLocaleString()
                : "—"}
            </div>
            <span className="text-xs text-[#6C47D9] font-semibold mt-1 block">Zero PII On-Chain</span>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-[#EAE6F5] shadow-sm">
            <span className="text-xs text-[#7A7C95] font-semibold uppercase">Total Verifications</span>
            <div className="text-2xl font-bold text-[#0D0E22] mt-1">
              {platformStats.totalVerifications !== null
                ? platformStats.totalVerifications.toLocaleString()
                : "—"}
            </div>
            <span className="text-xs text-emerald-600 font-semibold mt-1 block">Logged to Server Telemetry</span>
          </div>
        </div>
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
