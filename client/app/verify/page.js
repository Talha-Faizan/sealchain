"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  ShieldCheck,
  AlertTriangle,
  Upload,
  RefreshCw,
  Copy,
  Check,
  FileText,
  Lock,
  Zap,
  ArrowRight,
  Sparkles,
  Search,
} from "lucide-react";
import confetti from "canvas-confetti";
import { validateUploadedDocument } from "@/lib/crypto/documentValidator";
import { verifyBatchLeafOnChain } from "@/lib/web3/contracts";
import { logVerificationTelemetry } from "@/lib/api";
import Link from "next/link";

export default function VerifyPage() {
  const [verifying, setVerifying] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [activeFileName, setActiveFileName] = useState("");
  const [result, setResult] = useState(null);

  // Manual hash or JSON input state
  const [manualInput, setManualInput] = useState("");
  const [inputMode, setInputMode] = useState("file"); // "file" | "manual"

  // Check URL query parameters for batch proof verification (?leaf=...&root=...&proof=... or ?hash=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const leaf = params.get("leaf");
    const root = params.get("root");
    const proofParam = params.get("proof");
    const directHash = params.get("hash");

    if (leaf && root && proofParam) {
      try {
        const proof = JSON.parse(decodeURIComponent(proofParam));
        setActiveFileName(`Batch Leaf: ${leaf.slice(0, 10)}...`);
        setVerifying(true);

        const startTime = performance.now();
        verifyBatchLeafOnChain(leaf, proof, root)
          .then((res) => {
            const elapsed = Math.max(1, Math.round(performance.now() - startTime));
            const isValid = res.status === 1;
            const isRevoked = res.status === 2;

            setResult({
              isValid,
              status: isValid ? "VALID" : isRevoked ? "REVOKED" : "TAMPERED",
              cert: {
                studentName: "Batch Cohort Credential",
                degree: "Verified Document",
                institution: res.issuer || "Accredited Institution",
                issuerAddress: res.issuer,
                merkleRoot: root,
                leafHash: leaf,
                status: res.status,
                issuedAt: res.issuedAt ? new Date(res.issuedAt * 1000).toLocaleString() : "Permanent",
              },
              hash: leaf,
              executionTimeMs: elapsed,
              checks: [
                { name: "Merkle Tree Inclusion Proof", passed: isValid, detail: `Root: ${root.slice(0, 16)}...` },
                { name: "Leaf Fingerprint", passed: true, detail: `Leaf: ${leaf.slice(0, 16)}...` },
                { name: "Issuer Whitelist Registry", passed: res.status !== 4, detail: `Issuer: ${res.issuer?.slice(0, 12)}...` },
                { name: "Revocation Registry", passed: !isRevoked, detail: isRevoked ? "Leaf revoked on-chain" : "Status: Clean" },
              ],
            });

            if (isValid) {
              confetti({
                particleCount: 45,
                spread: 60,
                origin: { y: 0.6 },
                colors: ["#7852FF", "#9F75FF", "#10B981"],
              });
            }
          })
          .catch((err) => {
            setResult({
              isValid: false,
              status: "ERROR",
              error: "Batch on-chain verification failed: " + (err.shortMessage || err.message),
              hash: leaf,
              executionTimeMs: Math.round(performance.now() - startTime),
              checks: [
                { name: "On-Chain RPC Call", passed: false, detail: "Unable to verify batch proof against RPC node" },
              ],
            });
          })
          .finally(() => setVerifying(false));
      } catch (e) {
        console.warn("Failed to parse batch proof query params:", e);
      }
    } else if (directHash && /^0x[a-fA-F0-9]{64}$/.test(directHash)) {
      setManualInput(directHash);
      setActiveFileName(`Direct Hash: ${directHash.slice(0, 10)}...`);
      setVerifying(true);
      validateUploadedDocument(directHash, "Manual Hash Query")
        .then((validation) => {
          setResult(validation);
          logVerificationTelemetry(validation.hash, validation.status, "URL_PARAM");
        })
        .finally(() => setVerifying(false));
    }
  }, []);

  // Handle Real File Upload / Drop (Original PDF or JSON Receipt)
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setActiveFileName(file.name);
    setVerifying(true);

    try {
      const validation = await validateUploadedDocument(file, file.name);
      setResult(validation);

      // Log anonymous verification telemetry
      logVerificationTelemetry(validation.hash, validation.status, "FILE_DROP");

      if (validation.isValid) {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#7852FF", "#9F75FF", "#C496FF", "#10B981"],
        });
      }
    } catch (err) {
      setResult({
        isValid: false,
        status: "ERROR",
        error: "Validation failed: " + err.message,
        hash: "0x0000000000000000000000000000000000000000000000000000000000000000",
        executionTimeMs: 0,
        checks: [{ name: "Document Parsing", passed: false, detail: err.message }],
      });
    } finally {
      setVerifying(false);
    }
  };

  // Handle Manual Hash or Receipt JSON Submission
  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const query = manualInput.trim();
    if (!query) return;

    setVerifying(true);
    setActiveFileName("Pasted Query");

    try {
      // Test if input is JSON text
      let targetInput = query;
      if (query.startsWith("{")) {
        try {
          const parsed = JSON.parse(query);
          if (parsed.sha256) {
            targetInput = parsed.sha256;
          } else if (parsed.leaf && parsed.root && parsed.proof) {
            const fakeFile = new Blob([query], { type: "application/json" });
            const validation = await validateUploadedDocument(fakeFile, "receipt.json");
            setResult(validation);
            setVerifying(false);
            return;
          }
        } catch (jsonErr) {}
      }

      const validation = await validateUploadedDocument(targetInput, "Manual Hash Input");
      setResult(validation);
      logVerificationTelemetry(validation.hash, validation.status, "API");

      if (validation.isValid) {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#7852FF", "#9F75FF", "#10B981"],
        });
      }
    } catch (err) {
      setResult({
        isValid: false,
        status: "ERROR",
        error: "Query error: " + err.message,
        hash: query.slice(0, 66),
        executionTimeMs: 0,
        checks: [{ name: "Input Validation", passed: false, detail: err.message }],
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <Zap className="w-3.5 h-3.5" />
            Live Client-Side Web Crypto API Engine
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            Verifiable Document <span className="text-gradient-purple">Validator</span>
          </h1>
          <p className="mt-3 text-base text-[#555773] max-w-xl mx-auto">
            Drop your original PDF document, cryptographic receipt, or paste an on-chain hash.
            The client computes the exact SHA-256 fingerprint in-browser and checks single and batch consensus live.
          </p>

          {/* Mode Switcher */}
          <div className="mt-6 inline-flex p-1 rounded-full bg-white border border-[#EBE8F5] shadow-sm">
            <button
              onClick={() => setInputMode("file")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                inputMode === "file"
                  ? "bg-[#0D0E22] text-white shadow-sm"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              Drop Original Document / Receipt
            </button>
            <button
              onClick={() => setInputMode("manual")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                inputMode === "manual"
                  ? "bg-[#0D0E22] text-white shadow-sm"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              Paste Hash or Receipt JSON
            </button>
          </div>
        </div>

        {/* Action Bar: Link to Issuer */}
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-white border border-[#ECEAF5] shadow-[0_4px_20px_rgba(25,20,55,0.04)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-[#F3EFFE] text-[#6C47D9] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <div className="text-xs sm:text-sm font-bold text-[#0D0E22]">
                Need to Anchor a Document First?
              </div>
              <div className="text-xs text-[#7A7C95]">
                Anchor your original PDF or batch in the Issuer Portal without ever uploading files.
              </div>
            </div>
          </div>

          <Link
            href="/issuer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold transition-all shadow-sm active:scale-95"
          >
            <span>Open Issuer Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Validator Two-Column Card */}
        <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Input */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <h2 className="text-lg font-bold text-[#0D0E22] flex items-center gap-2">
                <span>{inputMode === "file" ? "Drop Original Document" : "Paste Query"}</span>
              </h2>

              {inputMode === "file" ? (
                <label className="border-2 border-dashed border-[#DCD5F2] hover:border-[#8752E8] bg-[#FAF8FE] hover:bg-[#F5F0FD] rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all group min-h-[260px]">
                  <input
                    type="file"
                    accept=".pdf,.json,.png,.jpg,.jpeg"
                    onChange={handleFileChange}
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
                    {verifying ? "Computing SHA-256 Digest in Browser..." : "Drop Original PDF or Receipt JSON"}
                  </span>
                  <span className="text-xs text-[#7A7C95] mt-1">
                    {activeFileName ? (
                      <>Active: <span className="font-mono text-[#6C47D9]">{activeFileName}</span></>
                    ) : (
                      "Supports original PDF files, JSON receipts, and proof bundles"
                    )}
                  </span>
                </label>
              ) : (
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <textarea
                    rows={6}
                    placeholder="Paste 32-byte hash (0x...) or receipt JSON content..."
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    className="w-full p-3.5 rounded-2xl bg-[#FAF8FE] border border-[#D5D0F8] text-xs font-mono text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                  <button
                    type="submit"
                    disabled={verifying || !manualInput.trim()}
                    className="w-full py-2.5 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{verifying ? "Querying On-Chain..." : "Verify On-Chain"}</span>
                  </button>
                </form>
              )}

              <div className="p-4 rounded-2xl bg-[#FAF9FD] border border-[#EBE8F5] text-xs text-[#7A7C95] space-y-1">
                <span className="font-bold text-[#0D0E22] block">Byte-Exact Cryptographic Verification:</span>
                <p>
                  The verifier hashes raw document bytes directly. If even one byte or character was altered after anchoring,
                  the hash shifts completely and consensus fails.
                </p>
              </div>
            </div>

            {/* Right Column: Verification Results */}
            <div className="lg:col-span-7 bg-[#FAF9FD] rounded-[28px] border border-[#EAE6F5] p-6 sm:p-8 min-h-[380px] flex flex-col justify-between">
              {result ? (
                <div>
                  {/* Verdict Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#ECEAF5]">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                          result.status === "VALID"
                            ? "bg-[#E6F9EE] text-[#0E9F6E]"
                            : result.status === "REVOKED"
                            ? "bg-[#FEF08A] text-[#CA8A04]"
                            : "bg-[#FDE8E8] text-[#E02424]"
                        }`}
                      >
                        {result.status === "VALID" ? (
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
                          className={`text-lg font-extrabold ${
                            result.status === "VALID"
                              ? "text-[#0E9F6E]"
                              : result.status === "REVOKED"
                              ? "text-[#CA8A04]"
                              : "text-[#E02424]"
                          }`}
                        >
                          {result.status === "VALID"
                            ? "AUTHENTIC & CRYPTOGRAPHICALLY VALID"
                            : result.status === "REVOKED"
                            ? "REVOKED BY ISSUING AUTHORITY"
                            : result.status === "ERROR"
                            ? "RPC CONNECTION / NETWORK ERROR"
                            : "TAMPERED / UNVERIFIED FINGERPRINT"}
                        </div>
                      </div>
                    </div>

                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-[#E3DCF8] text-[#6C47D9]">
                      ⚡ {result.executionTimeMs} ms client-side
                    </span>
                  </div>

                  {result.error && (
                    <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      {result.error}
                    </div>
                  )}

                  {/* Data Breakdown */}
                  <div className="mt-6 space-y-4 text-xs sm:text-sm">
                    {result.cert?.studentName && (
                      <div>
                        <span className="text-[#7A7C95] font-medium">Document Identifier / Label:</span>
                        <div className="font-bold text-[#0D0E22] text-base mt-0.5">
                          {result.cert.studentName}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[#7A7C95] font-medium">Issuing Authority:</span>
                        <div className="font-mono text-xs text-[#0D0E22] mt-0.5 truncate">
                          {result.cert?.issuerAddress || result.cert?.institution || "N/A"}
                        </div>
                      </div>
                      <div>
                        <span className="text-[#7A7C95] font-medium">Verification Path:</span>
                        <div className="font-medium text-[#0D0E22] mt-0.5 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 text-[#6C47D9]" />
                          <span>
                            {result.cert?.merkleRoot && result.cert.merkleRoot !== "Single On-Chain Anchor"
                              ? "O(1) Merkle Tree Batch"
                              : "CertificateRegistry Single Anchor"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Cryptographic Checks Checklist */}
                    <div className="pt-3 border-t border-[#ECEAF5]">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7A7C95] block mb-2">
                        Cryptographic Proof Pipeline:
                      </span>
                      <div className="space-y-1.5">
                        {result.checks?.map((check, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-white border border-[#EAE6F5] flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                                  check.passed
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {check.passed ? "✓" : "✗"}
                              </span>
                              <span className="font-semibold text-[#0D0E22]">{check.name}</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#7A7C95] truncate max-w-[200px]">
                              {check.detail}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Hashes */}
                    <div className="pt-2 border-t border-[#ECEAF5] space-y-2 font-mono text-[11px]">
                      <div>
                        <span className="text-[#7A7C95] font-sans font-medium text-xs block mb-1">
                          Evaluated SHA-256 Digest:
                        </span>
                        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E3DCF8] text-[#4B4D66] break-all">
                          <span>{result.hash}</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(result.hash);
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

                      {result.cert?.merkleRoot && (
                        <div>
                          <span className="text-[#7A7C95] font-sans font-medium text-xs block mb-1">
                            Merkle Anchor:
                          </span>
                          <div className="p-2 rounded-xl bg-white border border-[#E3DCF8] text-[#4B4D66] break-all">
                            {result.cert.merkleRoot}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center my-auto py-16">
                  <div className="w-14 h-14 rounded-full bg-[#EFEAFB] text-[#6C47D9] flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="text-base font-bold text-[#0D0E22]">Awaiting Document or Receipt</div>
                  <p className="text-xs text-[#7A7C95] max-w-sm mt-1">
                    Drop your original PDF file, receipt JSON, or paste an on-chain hash. The system calculates the exact SHA-256 digest client-side and validates against on-chain consensus.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
