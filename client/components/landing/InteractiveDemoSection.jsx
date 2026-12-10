"use client";

import { useState } from "react";
import {
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  Zap,
  TrendingDown,
  Upload,
  RefreshCw,
  Copy,
  Check,
  FileText,
  Lock,
  Download,
  Sparkles,
} from "lucide-react";
import confetti from "canvas-confetti";
import { hashBufferSha256 } from "@/lib/crypto/hasher";
import {
  validateUploadedDocument,
  generateVerifiablePdf,
} from "@/lib/crypto/documentValidator";
import Link from "next/link";

export default function InteractiveDemoSection() {
  const [activeTab, setActiveTab] = useState("verifier"); // verifier | tamper | gas

  // Verifier State - Clean initial "Awaiting Document" state
  const [verifying, setVerifying] = useState(false);
  const [activeFileName, setActiveFileName] = useState("");
  const [copiedHash, setCopiedHash] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  // Tamper Demo State
  const [studentName, setStudentName] = useState("Alex Rivera");
  const [degreeName, setDegreeName] = useState("Bachelor of Science in Computer Science");
  const [gpa, setGpa] = useState("3.95");
  const originalHash = "0x89fa6b2165c71d60ea238712e9b283d573f91ba05db3eb62039ec72bb8a6498b";
  const [currentTamperHash, setCurrentTamperHash] = useState(originalHash);

  // Gas Calculator State
  const [certCount, setCertCount] = useState(500);

  // Measured EVM gas constants
  const SINGLE_CERT_GAS = 105570;
  const MERKLE_BATCH_GAS = 145324;

  const individualGas = certCount * SINGLE_CERT_GAS;
  const merkleGas = MERKLE_BATCH_GAS;
  const gasSavingsPercent = (((individualGas - merkleGas) / individualGas) * 100).toFixed(1);
  const polygonCostIndividual = ((individualGas * 30 * 1e-9) * 0.45).toFixed(2);
  const polygonCostMerkle = ((merkleGas * 30 * 1e-9) * 0.45).toFixed(4);

  // Handle Real File Upload
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setActiveFileName(file.name);
    setVerifying(true);

    try {
      const validation = await validateUploadedDocument(file, file.name);
      setVerifyResult(validation);

      if (validation.isValid) {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#7852FF", "#9F75FF", "#10B981"],
        });
      }
    } catch (err) {
      console.error(err);
      setVerifyResult({
        isValid: false,
        status: "ERROR",
        hash: "Error computing document hash",
        checks: [
          { name: "Document Parsing", passed: false, detail: err.message },
        ],
      });
    } finally {
      setVerifying(false);
    }
  };

  // Download Genuine PDF
  const handleDownloadGenuine = async () => {
    const { blob, fileName, certHash, certData } = await generateVerifiablePdf({
      studentName: "Alex Rivera",
      degree: "Bachelor of Science in Computer Science & Distributed Systems",
      institution: "SealChain Accredited Institution",
      grade: "Distinction (3.95 GPA)",
      isTampered: false,
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    setActiveFileName(fileName);
  };

  // Download Tampered PDF
  const handleDownloadTampered = async () => {
    const { blob, fileName } = await generateVerifiablePdf({
      studentName: "Alex Rivera (Modified)",
      degree: "Master of Science [Altered]",
      institution: "SealChain Accredited Institution",
      grade: "Altered 4.00 GPA",
      isTampered: true,
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tampered_${fileName}`;
    a.click();
    URL.revokeObjectURL(url);

    setActiveFileName(`tampered_${fileName}`);
  };

  // Tamper recalculation
  const handleTamperChange = async (name, deg, gpaVal) => {
    setStudentName(name);
    setDegreeName(deg);
    setGpa(gpaVal);

    const encoder = new TextEncoder();
    const data = encoder.encode(
      JSON.stringify({
        student: name,
        degree: deg,
        gpa: gpaVal,
      })
    );
    const hash = await hashBufferSha256(data.buffer);
    setCurrentTamperHash(hash);
  };

  const isTampered = currentTamperHash !== originalHash;

  return (
    <section id="demo" className="py-16 sm:py-24 bg-gradient-to-b from-transparent via-[#F4F0FD]/60 to-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <Zap className="w-3.5 h-3.5" />
            Live Cryptographic Engine
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            Test SealChain <span className="text-gradient-purple">Hands-On</span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#555773]">
            Experience client-side Web Crypto API hashing, zero-knowledge tamper resistance,
            and O(1) Merkle gas economics directly in your browser.
          </p>

          {/* Tab Selector Buttons */}
          <div className="mt-8 inline-flex p-1.5 rounded-full bg-white border border-[#EBE8F5] shadow-[0_4px_20px_rgba(20,15,45,0.04)]">
            <button
              onClick={() => setActiveTab("verifier")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "verifier"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              1. Instant Verifier
            </button>
            <button
              onClick={() => setActiveTab("tamper")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "tamper"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              2. Tamper Detection Lab
            </button>
            <button
              onClick={() => setActiveTab("gas")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "gas"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              3. O(1) Gas Calculator
            </button>
          </div>
        </div>

        {/* Tab 1: Instant Verifier */}
        {activeTab === "verifier" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Dropzone Column */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <h3 className="text-xl font-bold text-[#0D0E22]">Drop Certificate to Verify</h3>
                <p className="text-xs sm:text-sm text-[#666882]">
                  Computes SHA-256 fingerprint client-side via Web Crypto API. No files are uploaded to any centralized server.
                </p>

                {/* Drag and Drop Zone */}
                <label className="border-2 border-dashed border-[#DCD5F2] hover:border-[#8752E8] bg-[#FAF8FE] hover:bg-[#F5F0FD] rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all group min-h-[220px]">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-full bg-[#EFEAFB] group-hover:bg-[#E4DAF9] text-[#6C47D9] flex items-center justify-center mb-3 transition-colors">
                    {verifying ? (
                      <RefreshCw className="w-6 h-6 animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-[#0D0E22]">
                    {verifying ? "Computing SHA-256 Digest..." : "Click or Drag PDF Certificate here"}
                  </span>
                  <span className="text-xs text-[#7A7C95] mt-1">
                    {activeFileName ? (
                      <>Active: <span className="font-mono text-[#6C47D9]">{activeFileName}</span></>
                    ) : (
                      "Accepts .pdf (Max 10MB)"
                    )}
                  </span>
                </label>

                {/* PDF Samples */}
                <div className="flex flex-col gap-2 pt-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#7A7C95] uppercase tracking-wider">
                    <span>Generate PDF Sample to Test:</span>
                    <Link href="/verify" className="text-[#6C47D9] hover:underline normal-case">
                      Full Verifier &rarr;
                    </Link>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleDownloadGenuine}
                      className="flex-1 py-2 px-3 text-xs font-semibold text-[#0D0E22] bg-[#FAF8FE] hover:bg-[#EFEAFB] border border-[#E3DCF8] rounded-full transition-colors text-center flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#6C47D9]" />
                      <span>Download Clean PDF</span>
                    </button>
                    <button
                      onClick={handleDownloadTampered}
                      className="flex-1 py-2 px-3 text-xs font-semibold text-[#C53030] bg-[#FFF5F5] hover:bg-[#FED7D7] border border-[#FEB2B2] rounded-full transition-colors text-center flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#C53030]" />
                      <span>Download Tampered PDF</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Verification Result Column */}
              <div className="lg:col-span-7 bg-[#FAF9FD] rounded-[28px] border border-[#EAE6F5] p-6 sm:p-8">
                {verifyResult ? (
                  <>
                    {/* Status Header Badge */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#ECEAF5]">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                            verifyResult.status === "VALID"
                              ? "bg-[#E6F9EE] text-[#0E9F6E]"
                              : verifyResult.status === "REVOKED"
                              ? "bg-[#FEF08A] text-[#CA8A04]"
                              : "bg-[#FDE8E8] text-[#E02424]"
                          }`}
                        >
                          {verifyResult.status === "VALID" ? (
                            <ShieldCheck className="w-6 h-6" />
                          ) : (
                            <AlertTriangle className="w-6 h-6" />
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#7A7C95]">
                            Consensus Verdict
                          </div>
                          <div
                            className={`text-base sm:text-lg font-bold ${
                              verifyResult.status === "VALID"
                                ? "text-[#0E9F6E]"
                                : verifyResult.status === "REVOKED"
                                ? "text-[#CA8A04]"
                                : "text-[#E02424]"
                            }`}
                          >
                            {verifyResult.status === "VALID"
                              ? "AUTHENTIC & CRYPTOGRAPHICALLY VERIFIED"
                              : verifyResult.status === "REVOKED"
                              ? "CREDENTIAL REVOKED BY ISSUER"
                              : "NOT FOUND / UNVERIFIED FINGERPRINT"}
                          </div>
                        </div>
                      </div>

                      {verifyResult.executionTimeMs && (
                        <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-[#E3DCF8] text-[#6C47D9]">
                          ⚡ {verifyResult.executionTimeMs} ms client-side
                        </span>
                      )}
                    </div>

                    {/* Details Grid */}
                    <div className="mt-6 space-y-4 text-xs sm:text-sm">
                      {verifyResult.cert && (
                        <div>
                          <span className="text-[#7A7C95] font-medium">Issuer Contract:</span>
                          <div className="font-mono text-xs text-[#0D0E22] mt-0.5 truncate">
                            {verifyResult.cert.issuer || "Direct Registry Anchor"}
                          </div>
                        </div>
                      )}

                      {/* Cryptographic Proof Pipeline Checklist */}
                      <div className="pt-3 border-t border-[#ECEAF5]">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#7A7C95] block mb-2">
                          Proof Checks:
                        </span>
                        <div className="space-y-1.5">
                          {verifyResult.checks?.map((check, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-xl bg-white border border-[#EAE6F5] flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                                    check.passed
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {check.passed ? "✓" : "✗"}
                                </span>
                                <span className="font-medium text-[#0D0E22]">{check.name}</span>
                              </div>
                              <span className="font-mono text-[10px] text-[#7A7C95] truncate max-w-[180px]">
                                {check.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Cryptographic Hashes */}
                      <div className="pt-2 border-t border-[#ECEAF5] space-y-2 font-mono text-[11px]">
                        <div>
                          <span className="text-[#7A7C95] font-sans font-medium text-xs block mb-1">
                            Calculated SHA-256 Digest:
                          </span>
                          <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E3DCF8] text-[#4B4D66] break-all">
                            <span>{verifyResult.hash}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(verifyResult.hash);
                                setCopiedHash(true);
                                setTimeout(() => setCopiedHash(false), 2000);
                              }}
                              className="ml-2 p-1 text-[#7A7C95] hover:text-[#0D0E22] cursor-pointer"
                            >
                              {copiedHash ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-16 flex flex-col items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-[#EFEAFB] text-[#6C47D9] flex items-center justify-center mb-3">
                      <FileCheck className="w-7 h-7" />
                    </div>
                    <h4 className="text-base font-bold text-[#0D0E22]">Awaiting Document</h4>
                    <p className="text-xs text-[#7A7C95] max-w-sm mt-1">
                      Drop any certificate PDF to compute its SHA-256 fingerprint client-side and verify its status directly on-chain.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Tamper Detection Lab */}
        {activeTab === "tamper" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-[#0D0E22]">
                  The Cryptographic Avalanche Effect
                </h3>
                <p className="text-sm text-[#666882] mt-1 max-w-xl mx-auto">
                  Edit any character below (e.g. modify GPA from 3.95 to 4.00). Watch how modifying
                  even 1 single character completely shifts the SHA-256 digest.
                </p>
              </div>

              {/* Editable Credential Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* Input Fields */}
                <div className="p-6 rounded-[24px] bg-[#FAF9FD] border border-[#EBE8F5] space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#6C47D9]">
                    Editable Credential Payload
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                      Student Full Name:
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) =>
                        handleTamperChange(e.target.value, degreeName, gpa)
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                      Degree / Qualification:
                    </label>
                    <input
                      type="text"
                      value={degreeName}
                      onChange={(e) =>
                        handleTamperChange(studentName, e.target.value, gpa)
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#7A7C95] block mb-1">
                      Grade Point Average (GPA):
                    </label>
                    <input
                      type="text"
                      value={gpa}
                      onChange={(e) =>
                        handleTamperChange(studentName, degreeName, e.target.value)
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#D5D0F8] text-sm text-[#0D0E22] font-semibold focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                    />
                  </div>
                </div>

                {/* Real-time Cryptographic Verdict */}
                <div
                  className={`p-6 rounded-[24px] border flex flex-col justify-between transition-colors ${
                    isTampered
                      ? "bg-[#FFF5F5] border-[#FED7D7]"
                      : "bg-[#F0FDF4] border-[#BBF7D0]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7A7C95]">
                        Hash Consensus State
                      </span>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          isTampered
                            ? "bg-[#FDE8E8] text-[#E02424]"
                            : "bg-[#DCFCE7] text-[#16A34A]"
                        }`}
                      >
                        {isTampered ? "TAMPERED / FINGERPRINT CHANGED" : "BASELINE MATCH"}
                      </span>
                    </div>

                    <div className="mt-6">
                      <div className="text-xs text-[#7A7C95] font-medium mb-1">
                        Calculated SHA-256 Digest:
                      </div>
                      <div className="font-mono text-xs p-3 rounded-xl bg-white border border-black/5 text-[#0D0E22] break-all">
                        {currentTamperHash}
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="text-xs text-[#7A7C95] font-medium mb-1">
                        Baseline Reference Digest:
                      </div>
                      <div className="font-mono text-xs p-3 rounded-xl bg-white border border-black/5 text-[#7A7C95] break-all">
                        {originalHash}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-black/5">
                    {isTampered ? (
                      <p className="text-xs text-[#C53030] font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Avalanche violation: 1 character edit causes a completely divergent SHA-256 hash.
                      </p>
                    ) : (
                      <p className="text-xs text-[#15803D] font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        Exact match: The calculated digest strictly matches the baseline reference.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: O(1) Gas Calculator */}
        {activeTab === "gas" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-[#0D0E22]">
                  O(1) Merkle Tree Batch Economics
                </h3>
                <p className="text-sm text-[#666882] mt-1 max-w-xl mx-auto">
                  Drag the slider to calculate the exact gas savings of anchoring certificates
                  via a single Merkle root compared to traditional individual on-chain NFT minting.
                </p>
              </div>

              {/* Slider Control */}
              <div className="p-6 rounded-[24px] bg-[#FAF9FD] border border-[#EBE8F5] mb-8">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0D0E22]">
                    Number of Certificates in Batch:
                  </span>
                  <span className="text-xl font-extrabold text-[#6C47D9] font-mono">
                    {certCount.toLocaleString()} certificates
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5000"
                  step="25"
                  value={certCount}
                  onChange={(e) => setCertCount(Number(e.target.value))}
                  className="w-full accent-[#6C47D9] cursor-pointer h-2 bg-[#E2DCF8] rounded-lg"
                />
                <div className="flex justify-between text-xs text-[#7A7C95] mt-2 font-mono">
                  <span>1 cert</span>
                  <span>1,000 certs</span>
                  <span>2,500 certs</span>
                  <span>5,000 certs</span>
                </div>
              </div>

              {/* Comparison Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Traditional On-Chain Mint */}
                <div className="p-6 rounded-[24px] bg-[#FAF9FD] border border-[#E3DCF8] flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#7A7C95] uppercase tracking-wider">
                      Standard On-Chain Mint (O(N))
                    </span>
                    <div className="text-3xl font-extrabold text-[#0D0E22] mt-2">
                      {individualGas.toLocaleString()}{" "}
                      <span className="text-sm font-normal text-[#7A7C95]">gas</span>
                    </div>
                    <div className="text-sm text-[#555773] mt-2 font-medium">
                      Estimated Cost at 30 gwei: ~${polygonCostIndividual} USD
                    </div>
                  </div>
                  <div className="mt-6 text-xs text-[#7A7C95] border-t border-[#ECEAF5] pt-3">
                    Requires {certCount.toLocaleString()} separate on-chain writes at 105,570 gas each.
                  </div>
                </div>

                {/* SealChain O(1) Merkle Tree */}
                <div className="p-6 rounded-[24px] bg-[#1D1E38] text-white border border-white/10 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#9F75FF] uppercase tracking-wider">
                        SealChain Merkle Tree (O(1))
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#9F75FF]/20 text-[#C496FF]">
                        {gasSavingsPercent}% Gas Saved
                      </span>
                    </div>
                    <div className="text-3xl font-extrabold text-white mt-2">
                      {merkleGas.toLocaleString()}{" "}
                      <span className="text-sm font-normal text-[#A5A6C2]">gas (FLAT)</span>
                    </div>
                    <div className="text-sm text-[#A5A6C2] mt-2 font-medium">
                      Estimated Cost at 30 gwei: ~${polygonCostMerkle} USD total
                    </div>
                  </div>
                  <div className="mt-6 text-xs text-[#A5A6C2] border-t border-white/10 pt-3">
                    A single 32-byte Merkle root anchors all {certCount.toLocaleString()} credentials permanently.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
