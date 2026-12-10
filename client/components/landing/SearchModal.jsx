"use client";

import { useState } from "react";
import { Search, X, ShieldCheck, ArrowRight, AlertTriangle, RefreshCw } from "lucide-react";
import { verifyCertificateOnChain } from "@/lib/web3/contracts";
import { useRouter } from "next/navigation";

export default function SearchModal({ isOpen, onClose, onSelectResult }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [error, setError] = useState(null);
  const router = useRouter();

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    setSearching(true);
    setError(null);
    setSearchResult(null);

    // Validate 32-byte hex hash format
    if (!query.startsWith("0x") || query.length !== 66) {
      setError("Please enter a valid 32-byte hex hash (e.g. 0x...)");
      setSearching(false);
      return;
    }

    try {
      const res = await verifyCertificateOnChain(query);
      setSearchResult({
        hash: query,
        status: res.status,
        statusLabel:
          res.status === 1
            ? "Valid & Authentic"
            : res.status === 2
            ? "Revoked"
            : res.status === 3
            ? "Expired"
            : res.status === 4
            ? "Issuer Suspended"
            : "Not Found / Unverified",
        cert: res.cert,
        soulbound: res.soulbound,
      });
    } catch (err) {
      setError(`On-chain query failed: ${err.message}`);
    } finally {
      setSearching(false);
    }
  };

  const handleNavigateToVerify = () => {
    if (!searchResult) return;
    onClose();
    router.push(`/verify?hash=${searchResult.hash}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-[28px] bg-white border border-[#EAE6F5] shadow-[0_25px_70px_rgba(20,15,50,0.15)] overflow-hidden p-6 sm:p-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#ECEAF5]">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-[#6C47D9]" />
            <h3 className="text-lg font-bold text-[#0D0E22]">Query On-Chain Credential Registry</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input */}
        <form onSubmit={handleSearch} className="mt-4">
          <div className="flex gap-2">
            <input
              type="text"
              autoFocus
              placeholder="Paste 32-byte on-chain certificate hash (0x...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-3 rounded-2xl bg-[#FAF8FE] border border-[#D5D0F8] text-xs font-mono text-[#0D0E22] placeholder:text-[#9A9CB5] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
            />
            <button
              type="submit"
              disabled={searching}
              className="py-3 px-5 rounded-2xl bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? "Verifying..." : "Search"}</span>
            </button>
          </div>
          {error && <p className="text-xs text-rose-600 mt-2 font-medium">{error}</p>}
        </form>

        {/* Results */}
        <div className="mt-4 max-h-[300px] overflow-y-auto space-y-2">
          {searchResult ? (
            <div
              onClick={handleNavigateToVerify}
              className="p-4 rounded-2xl bg-[#FAF9FD] hover:bg-[#F2EEFC] border border-[#EBE8F5] cursor-pointer transition-colors flex items-center justify-between group"
            >
              <div>
                <div className="text-xs font-mono text-[#7A7C95] break-all">
                  {searchResult.hash}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-[#555773]">
                  {searchResult.cert?.issuer && (
                    <span>
                      Issuer: <span className="font-mono">{searchResult.cert.issuer.slice(0, 10)}...</span>
                    </span>
                  )}
                  {searchResult.soulbound && (
                    <span className="text-[#6C47D9] font-bold">
                      Soulbound #{searchResult.soulbound.tokenId}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    searchResult.status === 1
                      ? "bg-[#DCFCE7] text-[#16A34A]"
                      : searchResult.status === 2
                      ? "bg-[#FDE8E8] text-[#E02424]"
                      : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {searchResult.statusLabel}
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#6C47D9] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-[#7A7C95]">
              Enter a certificate hash to query the connected smart contract directly.
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-[#ECEAF5] text-center text-xs text-[#7A7C95]">
          Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 border text-[10px] font-mono">ESC</kbd> to close
        </div>
      </div>
    </div>
  );
}
