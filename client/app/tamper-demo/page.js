"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  AlertTriangle,
  ShieldCheck,
  Zap,
  RefreshCw,
  Download,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { hashBufferSha256 } from "@/lib/crypto/hasher";
import { generateVerifiablePdf } from "@/lib/crypto/documentValidator";
import {
  verifyCertificateOnChain,
  getContractAddresses,
  getRegistryStatus,
} from "@/lib/web3/contracts";
import Link from "next/link";

export default function TamperDemoPage() {
  const [studentName, setStudentName] = useState("Alex Rivera");
  const [degreeName, setDegreeName] = useState("Bachelor of Science in Computer Science");
  const [gpa, setGpa] = useState("3.95");
  const [honors, setHonors] = useState("Summa Cum Laude");

  // Genuine baseline payload
  const GENUINE_RECORD = {
    student: "Alex Rivera",
    degree: "Bachelor of Science in Computer Science",
    gpa: "3.95",
    honors: "Summa Cum Laude",
  };

  const [currentHash, setCurrentHash] = useState("");
  const [originalHash, setOriginalHash] = useState("");
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [chainInfo, setChainInfo] = useState({ chainId: 31337, connected: false });
  const [downloading, setDownloading] = useState(false);

  // Initialize hash and chain status
  useEffect(() => {
    async function init() {
      const encoder = new TextEncoder();
      const genuineBytes = encoder.encode(JSON.stringify(GENUINE_RECORD));
      const genHash = await hashBufferSha256(genuineBytes.buffer);
      setOriginalHash(genHash);
      setCurrentHash(genHash);

      const status = await getRegistryStatus();
      if (status.connected) {
        setChainInfo({ chainId: status.chainId, connected: true });
      }

      await checkOnChain(genHash);
    }
    init();
  }, []);

  const checkOnChain = async (hash) => {
    setLoading(true);
    try {
      const res = await verifyCertificateOnChain(hash);
      setVerificationResult(res);
    } catch (err) {
      setVerificationResult({
        status: 0,
        error: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (name, deg, gpaVal, hon) => {
    setStudentName(name);
    setDegreeName(deg);
    setGpa(gpaVal);
    setHonors(hon);

    const encoder = new TextEncoder();
    const data = encoder.encode(
      JSON.stringify({
        student: name,
        degree: deg,
        gpa: gpaVal,
        honors: hon,
      })
    );
    const hash = await hashBufferSha256(data.buffer);
    setCurrentHash(hash);
    await checkOnChain(hash);
  };

  const isTampered = currentHash !== originalHash;

  // Visual bit divergence metric (hex diff)
  const diffChars = originalHash
    ? [...currentHash].filter((c, i) => c !== originalHash[i]).length
    : 0;
  const bitDivergencePercent = originalHash
    ? Math.min(100, Math.round((diffChars / (originalHash.length - 2)) * 100))
    : 0;

  const addresses = getContractAddresses();

  const handleDownloadSamplePdf = async (tampered) => {
    setDownloading(true);
    try {
      const { blob, fileName } = await generateVerifiablePdf({
        studentName: tampered ? `${studentName} (MODIFIED)` : GENUINE_RECORD.student,
        degree: tampered ? `${degreeName} [ALTERED]` : GENUINE_RECORD.degree,
        institution: "SealChain Accredited University Legal Registry",
        grade: tampered ? `Altered GPA ${gpa}` : `Distinction (${GENUINE_RECORD.gpa} GPA)`,
        isTampered: tampered,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = tampered ? `tampered_${fileName}` : fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <Zap className="w-3.5 h-3.5" />
            Live Cryptographic Avalanche Playground
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            Tamper Detection <span className="text-gradient-purple">Lab</span>
          </h1>
          <p className="mt-3 text-base text-[#555773]">
            Test the mathematical properties of SHA-256 and smart contract verification. Modify even 1
            character to observe the complete avalanche collapse of cryptographic trust on the connected blockchain.
          </p>
          <div className="mt-3 inline-flex items-center gap-2 text-xs text-[#7A7C95] font-mono">
            <span className={`w-2 h-2 rounded-full ${chainInfo.connected ? "bg-emerald-500" : "bg-amber-500"}`}></span>
            <span>Network: Chain ID {chainInfo.chainId} ({chainInfo.connected ? "RPC Connected" : "Connecting..."})</span>
          </div>
        </div>

        {/* Playground Grid */}
        <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Form inputs */}
            <div className="p-6 sm:p-8 rounded-[28px] bg-[#FAF9FD] border border-[#EBE8F5] space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECEAF5]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6C47D9]">
                  Off-Chain Academic Record
                </span>
                <button
                  onClick={() =>
                    handleUpdate(
                      GENUINE_RECORD.student,
                      GENUINE_RECORD.degree,
                      GENUINE_RECORD.gpa,
                      GENUINE_RECORD.honors
                    )
                  }
                  className="text-xs text-[#7A7C95] hover:text-[#0D0E22] flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Reset to Genuine
                </button>
              </div>

              <div>
                <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                  Recipient Name:
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) =>
                    handleUpdate(e.target.value, degreeName, gpa, honors)
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                  Conferred Degree:
                </label>
                <input
                  type="text"
                  value={degreeName}
                  onChange={(e) =>
                    handleUpdate(studentName, e.target.value, gpa, honors)
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                    GPA:
                  </label>
                  <input
                    type="text"
                    value={gpa}
                    onChange={(e) =>
                      handleUpdate(studentName, degreeName, e.target.value, honors)
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                    Honors:
                  </label>
                  <input
                    type="text"
                    value={honors}
                    onChange={(e) =>
                      handleUpdate(studentName, degreeName, gpa, e.target.value)
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => handleDownloadSamplePdf(false)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-[#0D0E22] bg-white hover:bg-[#F2EEFC] border border-[#D5D0F8] rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#6C47D9]" />
                  <span>Download Genuine PDF</span>
                </button>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => handleDownloadSamplePdf(true)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-rose-600" />
                  <span>Download Tampered PDF</span>
                </button>
              </div>
            </div>

            {/* Cryptographic Result */}
            <div
              className={`p-6 sm:p-8 rounded-[28px] border flex flex-col justify-between transition-colors ${
                isTampered
                  ? "bg-[#FFF5F5] border-[#FED7D7]"
                  : "bg-[#F0FDF4] border-[#BBF7D0]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-black/5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7A7C95]">
                    Consensus State
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      isTampered
                        ? "bg-[#FDE8E8] text-[#E02424]"
                        : "bg-[#DCFCE7] text-[#16A34A]"
                    }`}
                  >
                    {isTampered ? "TAMPERED / FINGERPRINT MISMATCH" : "GENUINE SAMPLE MATCH"}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#7A7C95] font-medium mb-1">
                      <span>Calculated SHA-256 Fingerprint:</span>
                      {isTampered && (
                        <span className="text-[#C53030] font-bold">
                          {bitDivergencePercent}% Bit Divergence
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-xs p-3 rounded-xl bg-white border border-black/5 text-[#0D0E22] break-all shadow-sm">
                      {currentHash || "Computing..."}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs text-[#7A7C95] font-medium block mb-1">
                      Original Benchmark Fingerprint:
                    </span>
                    <div className="font-mono text-xs p-3 rounded-xl bg-white border border-black/5 text-[#7A7C95] break-all shadow-sm">
                      {originalHash}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs text-[#7A7C95] font-medium block mb-1">
                      Live Smart Contract Query Result:
                    </span>
                    <div className="font-mono text-xs p-2.5 rounded-xl bg-white/80 border border-black/5 text-[#4B4D66]">
                      {loading ? (
                        <span>Querying smart contract on-chain...</span>
                      ) : (
                        <span>
                          Contract Status: {verificationResult?.status === 1 ? "VALID & ANCHORED (1)" : verificationResult?.status === 2 ? "REVOKED (2)" : "NOT FOUND ON-CHAIN (0)"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-black/5 flex flex-col gap-3">
                {isTampered ? (
                  <div className="flex items-start gap-2 text-xs text-[#C53030] font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Avalanche violation: 1 single altered byte completely mutates the SHA-256 digest.
                      The altered hash does not match the baseline fingerprint.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-xs text-[#15803D] font-semibold">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Cryptographic match: Payload byte stream strictly matches the original benchmark fingerprint.
                    </span>
                  </div>
                )}

                <Link
                  href="/verify"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold transition-all mt-1"
                >
                  <span>Test in Full Document Verifier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
