"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  Lock,
  Award,
  Download,
  Share2,
  ShieldCheck,
  Check,
  ExternalLink,
  Search,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import confetti from "canvas-confetti";
import { generateVerifiablePdf } from "@/lib/crypto/documentValidator";
import {
  getSoulboundToken,
  getContractAddresses,
  getRegistryStatus,
} from "@/lib/web3/contracts";
import Link from "next/link";

export default function StudentPage() {
  const [copiedVC, setCopiedVC] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [searchTokenId, setSearchTokenId] = useState("1");
  const [tokenRecord, setTokenRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chainInfo, setChainInfo] = useState({ chainId: 31337, connected: false });

  const loadToken = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const reg = await getRegistryStatus();
      if (reg.connected) {
        setChainInfo({ chainId: reg.chainId, connected: true });
      }

      const record = await getSoulboundToken(id);
      setTokenRecord(record);
    } catch (err) {
      console.warn("Failed to load soulbound token:", err);
      setTokenRecord(null);
      setError(`No soulbound token found for Token #${id} on connected chain.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadToken("1");
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTokenId.trim()) return;
    loadToken(searchTokenId.trim());
  };

  const handleDownloadPdf = async () => {
    if (!tokenRecord) return;
    setDownloadingPdf(true);
    try {
      const { blob, fileName } = await generateVerifiablePdf({
        studentName: `Token Holder (${tokenRecord.owner.slice(0, 8)}...${tokenRecord.owner.slice(-6)})`,
        degree: "Academic Credential Record",
        institution: "Accredited Institution",
        grade: "Conferred on-chain",
        isTampered: false,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `soulbound_token_${tokenRecord.tokenId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.7 },
        colors: ["#7852FF", "#9F75FF", "#10B981"],
      });
    } catch (err) {
      console.error(err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadVC = () => {
    if (!tokenRecord) return;
    const vcData = {
      "@context": [
        "https://www.w3.org/2018/credentials/v1",
        "https://schema.org"
      ],
      id: `urn:uuid:sealchain-token-${tokenRecord.tokenId}`,
      type: ["VerifiableCredential", "SoulboundAcademicCredential"],
      issuer: {
        id: `did:pkh:eip155:${chainInfo.chainId}:${tokenRecord.contractAddress}`,
      },
      issuanceDate: new Date().toISOString(),
      credentialSubject: {
        id: `did:pkh:eip155:${chainInfo.chainId}:${tokenRecord.owner}`,
        tokenId: tokenRecord.tokenId,
        standard: "ERC-5192 (Minimal Soulbound Token)",
        isLocked: tokenRecord.isLocked,
        metadataURI: tokenRecord.tokenUri || undefined,
      },
      proof: {
        type: "OnChainContractState",
        contract: tokenRecord.contractAddress,
        chainId: chainInfo.chainId,
      },
    };

    const blob = new Blob([JSON.stringify(vcData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `token_${tokenRecord.tokenId}_w3c_verifiable_credential.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <Award className="w-3.5 h-3.5" />
            Decentralized Credential Vault
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            My Soulbound <span className="text-gradient-purple">Credentials</span>
          </h1>
          <p className="mt-3 text-base text-[#555773]">
            Inspect live non-transferable ERC-5192 Soulbound Tokens permanently bound to your wallet address.
            Download verifiable proof documents and export W3C-compliant JSON-LD credentials.
          </p>

          {/* Search Token ID */}
          <form onSubmit={handleSearch} className="mt-6 flex max-w-sm mx-auto gap-2">
            <input
              type="number"
              min="1"
              value={searchTokenId}
              onChange={(e) => setSearchTokenId(e.target.value)}
              placeholder="Query Token ID..."
              className="flex-1 px-4 py-2 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
            />
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 rounded-xl bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{loading ? "Searching..." : "Inspect"}</span>
            </button>
          </form>
        </div>

        {/* Certificate Card or Error */}
        {error ? (
          <div className="rounded-[32px] bg-white border border-rose-200 p-8 text-center shadow-sm">
            <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
            <h3 className="text-base font-bold text-[#0D0E22]">Credential Not Found</h3>
            <p className="text-xs text-[#7A7C95] mt-1">{error}</p>
            <button
              onClick={() => loadToken("1")}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF9FD] border border-[#D5D0F8] text-xs font-semibold text-[#6C47D9]"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Load Genesis Token #1</span>
            </button>
          </div>
        ) : tokenRecord ? (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)] relative overflow-hidden">
            {/* Top Decorative Lavender Wave */}
            <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-[#7852FF] via-[#9F75FF] to-[#C496FF]" />

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#ECEAF5]">
              <div>
                <span className="text-xs font-bold text-[#6C47D9] uppercase tracking-wider">
                  Live On-Chain Credential
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D0E22] mt-1">
                  Soulbound Credential #{tokenRecord.tokenId}
                </h2>
                <div className="text-xs sm:text-sm text-[#7A7C95] mt-1">
                  Chain ID: {chainInfo.chainId} &middot; Contract Verified
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FE] border border-[#E3DCF8] text-[#6C47D9] text-xs font-bold shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span>{tokenRecord.isLocked ? "ERC-5192 Locked" : "Unlocked"}</span>
              </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-6 text-xs sm:text-sm">
              <div>
                <span className="text-[#7A7C95] font-medium">Bound Owner Address:</span>
                <div className="font-mono font-bold text-[#0D0E22] text-xs mt-0.5 break-all">
                  {tokenRecord.owner}
                </div>
              </div>

              <div>
                <span className="text-[#7A7C95] font-medium">Soulbound Token ID:</span>
                <div className="font-bold text-[#0D0E22] text-base mt-0.5 font-mono">
                  #{tokenRecord.tokenId}
                </div>
              </div>

              <div>
                <span className="text-[#7A7C95] font-medium">Smart Contract Address:</span>
                <div className="font-mono text-xs text-[#4B4D66] mt-0.5 truncate">
                  {tokenRecord.contractAddress}
                </div>
              </div>

              <div>
                <span className="text-[#7A7C95] font-medium">Transferability Status:</span>
                <div className="font-semibold text-emerald-600 mt-0.5 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" />
                  {tokenRecord.isLocked
                    ? "Non-Transferable (locked == true)"
                    : "Transferable"}
                </div>
              </div>

              {tokenRecord.tokenUri && (
                <div className="sm:col-span-2">
                  <span className="text-[#7A7C95] font-medium">Metadata URI:</span>
                  <div className="font-mono text-xs text-[#4B4D66] mt-0.5 break-all">
                    {tokenRecord.tokenUri}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-6 border-t border-[#ECEAF5] flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloadingPdf ? "Generating PDF..." : "Download Official PDF"}</span>
                </button>

                <button
                  onClick={handleDownloadVC}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FAF9FD] hover:bg-[#F2EEFC] border border-[#E3DCF8] text-[#0D0E22] text-xs sm:text-sm font-semibold transition-all active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#6C47D9]" />
                  <span>Export W3C JSON-LD</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FAF9FD] hover:bg-[#F2EEFC] border border-[#E3DCF8] text-[#0D0E22] text-xs font-semibold transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#6C47D9]" />
                  <span>Open in Verifier</span>
                </Link>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `${window.location.origin}/student?token=${tokenRecord.tokenId}`
                    );
                    setCopiedVC(true);
                    setTimeout(() => setCopiedVC(false), 2000);
                  }}
                  className="p-2.5 rounded-full bg-[#FAF9FD] hover:bg-[#F2EEFC] border border-[#E3DCF8] text-[#0D0E22] transition-colors cursor-pointer"
                  title="Share Verification Link"
                >
                  {copiedVC ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Share2 className="w-4 h-4 text-[#6C47D9]" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
