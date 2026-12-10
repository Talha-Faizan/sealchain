"use client";

import { useState } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  Check,
  ArrowRight,
  Download,
  Sparkles,
  Layers,
  Database,
  Lock,
  ExternalLink,
  AlertTriangle,
  FileText,
  Copy,
  RefreshCw,
  FolderArchive,
} from "lucide-react";
import confetti from "canvas-confetti";
import { hashBufferSha256 } from "@/lib/crypto/hasher";
import { SimpleMerkleTree } from "@/lib/crypto/merkleTree";
import { generateVerifiablePdf } from "@/lib/crypto/documentValidator";
import {
  issueSingleCertificateOnServer,
  revokeCertificateOnServer,
  anchorBatchOnServer,
  registerBatchProofsOnServer,
} from "@/lib/api";
import { getContractAddresses } from "@/lib/web3/contracts";
import Link from "next/link";

export default function IssuerPage() {
  const [tab, setTab] = useState("anchor-existing"); // "anchor-existing" | "batch" | "sample-generator"

  // -------------------------------------------------------------
  // TAB 1: Anchor Existing Document State
  // -------------------------------------------------------------
  const [originalFile, setOriginalFile] = useState(null);
  const [computedSha256, setComputedSha256] = useState("");
  const [isHashingOriginal, setIsHashingOriginal] = useState(false);
  const [isAnchoringOriginal, setIsAnchoringOriginal] = useState(false);
  const [isRevokingOriginal, setIsRevokingOriginal] = useState(false);
  const [originalAnchorResult, setOriginalAnchorResult] = useState(null);
  const [originalAnchorError, setOriginalAnchorError] = useState(null);
  const [copiedHash, setCopiedHash] = useState(false);

  // Handle file selection for Original Document
  const handleOriginalFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOriginalFile(file);
    setOriginalAnchorResult(null);
    setOriginalAnchorError(null);
    setIsHashingOriginal(true);

    try {
      // Compute SHA-256 strictly in the browser using Web Crypto API
      const buffer = await file.arrayBuffer();
      const hash = await hashBufferSha256(buffer);
      setComputedSha256(hash);
    } catch (err) {
      console.error("Hashing failed:", err);
      setOriginalAnchorError("Failed to compute SHA-256 digest in browser: " + err.message);
    } finally {
      setIsHashingOriginal(false);
    }
  };

  // Anchor the computed hash on-chain
  const handleAnchorOriginal = async () => {
    if (!computedSha256 || !originalFile) return;

    setIsAnchoringOriginal(true);
    setOriginalAnchorError(null);

    try {
      // Call server issuer wallet / relayer to anchor hash via issue(hash)
      const res = await issueSingleCertificateOnServer(computedSha256, 0);
      const addresses = getContractAddresses();

      const receipt = {
        sha256: computedSha256,
        fileName: originalFile.name,
        fileSize: originalFile.size,
        txHash: res.txHash,
        blockNumber: res.blockNumber,
        contractAddress: addresses.CertificateRegistry,
        chainId: 31337,
        issuerAddress: res.issuerAddress,
        timestamp: new Date().toISOString(),
        standard: "SealChain-Single-Anchor-v1",
      };

      setOriginalAnchorResult(receipt);

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#7852FF", "#9F75FF", "#10B981"],
      });
    } catch (err) {
      console.error("Anchoring error:", err);
      setOriginalAnchorError(err.message || "Failed to anchor document hash on-chain");
    } finally {
      setIsAnchoringOriginal(false);
    }
  };

  // Download JSON Receipt
  const handleDownloadReceipt = () => {
    if (!originalAnchorResult) return;
    const blob = new Blob([JSON.stringify(originalAnchorResult, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sealchain_receipt_${originalAnchorResult.sha256.slice(2, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Revoke anchored original document
  const handleRevokeOriginal = async () => {
    if (!originalAnchorResult?.sha256) return;
    setIsRevokingOriginal(true);
    try {
      const res = await revokeCertificateOnServer(
        originalAnchorResult.sha256,
        "Recalled by issuing authority"
      );
      setOriginalAnchorResult((prev) => ({
        ...prev,
        isRevoked: true,
        revocationTx: res.txHash,
      }));
    } catch (err) {
      alert("Revocation failed: " + err.message);
    } finally {
      setIsRevokingOriginal(false);
    }
  };

  // -------------------------------------------------------------
  // TAB 2: Batch Mode (Multiple PDFs or CSV of Hashes)
  // -------------------------------------------------------------
  const [batchFiles, setBatchFiles] = useState([]);
  const [batchLeaves, setBatchLeaves] = useState([]); // [{ fileName, fileSize, leafHash }]
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [isAnchoringBatch, setIsAnchoringBatch] = useState(false);
  const [batchMerkleRoot, setBatchMerkleRoot] = useState("");
  const [batchProofBundle, setBatchProofBundle] = useState(null);
  const [batchError, setBatchError] = useState(null);

  // Handle multiple PDF upload
  const handleMultiplePdfsSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setBatchFiles(files);
    setIsProcessingBatch(true);
    setBatchError(null);
    setBatchMerkleRoot("");
    setBatchProofBundle(null);

    try {
      const leaves = [];
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const hash = await hashBufferSha256(buffer);
        leaves.push({
          fileName: file.name,
          fileSize: file.size,
          leafHash: hash,
        });
      }

      setBatchLeaves(leaves);

      // Build OpenZeppelin-compatible Merkle tree in browser
      const leafHashes = leaves.map((l) => l.leafHash);
      const tree = new SimpleMerkleTree(leafHashes);
      const root = tree.getRoot();
      setBatchMerkleRoot(root);

      // Generate proofs
      const proofsMap = {};
      const leavesWithProofs = leaves.map((l) => {
        const proof = tree.getProof(l.leafHash);
        proofsMap[l.leafHash] = proof;
        return {
          ...l,
          proof,
          verificationUrl: `/verify?leaf=${l.leafHash}&root=${root}&proof=${encodeURIComponent(
            JSON.stringify(proof)
          )}`,
        };
      });

      setBatchLeaves(leavesWithProofs);

      // Construct proof bundle
      const addresses = getContractAddresses();
      const bundle = {
        merkleRoot: root,
        count: leaves.length,
        contractAddress: addresses.CertificateRegistry,
        chainId: 31337,
        timestamp: new Date().toISOString(),
        standard: "SealChain-Batch-MerkleProof-v1",
        proofs: proofsMap,
        documents: leavesWithProofs.map((l) => ({
          fileName: l.fileName,
          fileSize: l.fileSize,
          leafHash: l.leafHash,
        })),
      };
      setBatchProofBundle(bundle);

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#7852FF", "#9F75FF", "#C496FF"],
      });
    } catch (err) {
      console.error("Batch hashing error:", err);
      setBatchError("Failed to hash and build Merkle tree: " + err.message);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Submit Batch Root On-Chain
  const handleAnchorBatchOnChain = async () => {
    if (!batchMerkleRoot || !batchProofBundle) return;
    setIsAnchoringBatch(true);
    setBatchError(null);

    try {
      // 1. Submit on-chain issueBatch(root, count, metadataURI)
      const res = await anchorBatchOnServer(
        batchMerkleRoot,
        null,
        batchLeaves.length,
        `bafkrei${batchMerkleRoot.slice(2, 20)}`,
        true
      );

      // 2. Register proofs on server so verifiers can lookup without manual params
      await registerBatchProofsOnServer(batchMerkleRoot, batchProofBundle.proofs);

      setBatchProofBundle((prev) => ({
        ...prev,
        txHash: res.txHash,
        isAnchored: true,
      }));

      confetti({
        particleCount: 70,
        spread: 80,
        origin: { y: 0.5 },
        colors: ["#10B981", "#7852FF", "#C496FF"],
      });
    } catch (err) {
      console.error("Batch anchoring error:", err);
      setBatchError("Failed to anchor batch on-chain: " + err.message);
    } finally {
      setIsAnchoringBatch(false);
    }
  };

  // Download Proof Bundle JSON
  const handleDownloadProofBundle = () => {
    if (!batchProofBundle) return;
    const blob = new Blob([JSON.stringify(batchProofBundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proof_bundle_${batchMerkleRoot.slice(2, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // -------------------------------------------------------------
  // TAB 3: Sample Certificate Generator (Demo Only)
  // -------------------------------------------------------------
  const [sampleStudentName, setSampleStudentName] = useState("Alex Rivera");
  const [sampleDegree, setSampleDegree] = useState("Bachelor of Science in Computer Science");
  const [sampleInstitution, setSampleInstitution] = useState("SealChain Accredited Institution");
  const [sampleGrade, setSampleGrade] = useState("Distinction (3.95 GPA)");
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [generatedSample, setGeneratedSample] = useState(null);

  const handleGenerateSample = async (e) => {
    e.preventDefault();
    setIsGeneratingSample(true);

    try {
      const { blob, fileName, certHash, certData } = await generateVerifiablePdf({
        studentName: sampleStudentName,
        degree: sampleDegree,
        institution: sampleInstitution,
        grade: sampleGrade,
        isTampered: false,
      });

      const anchorResult = await issueSingleCertificateOnServer(certHash, 0);

      setGeneratedSample({
        blob,
        fileName,
        certHash,
        certData,
        txHash: anchorResult.txHash,
        blockNumber: anchorResult.blockNumber,
      });

      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.6 },
        colors: ["#7852FF", "#9F75FF", "#10B981"],
      });
    } catch (err) {
      alert("Sample generation failed: " + err.message);
    } finally {
      setIsGeneratingSample(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Authorized Issuer Portal
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            Cryptographic Document <span className="text-gradient-purple">Anchoring</span>
          </h1>
          <p className="mt-3 text-base text-[#555773] max-w-xl mx-auto">
            Anchor your own original PDF diplomas or documents on-chain. Files are fingerprinted
            entirely inside your browser and are never uploaded to any server.
          </p>

          {/* Tab Selector */}
          <div className="mt-8 inline-flex p-1.5 rounded-full bg-white border border-[#EBE8F5] shadow-[0_4px_20px_rgba(20,15,45,0.04)] flex-wrap justify-center">
            <button
              onClick={() => setTab("anchor-existing")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                tab === "anchor-existing"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              1. Anchor Existing Document
            </button>
            <button
              onClick={() => setTab("batch")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                tab === "batch"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              2. Batch Anchor Multiple PDFs
            </button>
            <button
              onClick={() => setTab("sample-generator")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                tab === "sample-generator"
                  ? "bg-[#0D0E22] text-white shadow-md"
                  : "text-[#555773] hover:text-[#0D0E22]"
              }`}
            >
              3. Sample Generator (Demo)
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: Anchor Existing Document */}
        {/* ------------------------------------------------------------- */}
        {tab === "anchor-existing" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Dropzone Column */}
              <div className="lg:col-span-6 space-y-4">
                <h2 className="text-lg font-bold text-[#0D0E22]">Select Your Original PDF Document</h2>
                <p className="text-xs text-[#7A7C95]">
                  Select your institution&apos;s original diploma, transcript, or certificate PDF. Your browser computes
                  its exact SHA-256 fingerprint. The file is <strong>never uploaded</strong> and remains strictly on your device.
                </p>

                <label className="border-2 border-dashed border-[#DCD5F2] hover:border-[#8752E8] bg-[#FAF8FE] hover:bg-[#F5F0FD] rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[220px]">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleOriginalFileSelect}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-full bg-[#EFEAFB] text-[#6C47D9] flex items-center justify-center mb-3">
                    {isHashingOriginal ? (
                      <RefreshCw className="w-6 h-6 animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-[#0D0E22]">
                    {originalFile ? originalFile.name : "Click or Drag Original PDF Here"}
                  </span>
                  <span className="text-xs text-[#7A7C95] mt-1">
                    {originalFile
                      ? `${(originalFile.size / 1024).toFixed(1)} KB`
                      : "Accepts any original PDF document"}
                  </span>
                </label>

                {computedSha256 && (
                  <div className="p-4 rounded-2xl bg-[#FAF9FD] border border-[#EBE8F5] space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#7A7C95]">
                      <span className="font-semibold text-[#0D0E22]">Calculated SHA-256 Digest:</span>
                      <span className="font-mono text-[10px] text-emerald-600 font-bold">In-Browser Web Crypto</span>
                    </div>
                    <div className="font-mono text-xs p-2.5 rounded-xl bg-white border border-[#E3DCF8] text-[#4B4D66] break-all flex items-center justify-between">
                      <span>{computedSha256}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(computedSha256);
                          setCopiedHash(true);
                          setTimeout(() => setCopiedHash(false), 2000);
                        }}
                        className="ml-2 p-1 text-[#7A7C95] hover:text-[#0D0E22] cursor-pointer"
                        title="Copy Hash"
                      >
                        {copiedHash ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {originalAnchorError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {originalAnchorError}
                  </div>
                )}

                <button
                  onClick={handleAnchorOriginal}
                  disabled={!computedSha256 || isAnchoringOriginal || originalAnchorResult}
                  className="w-full py-3 px-6 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-sm font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#C496FF]" />
                  <span>
                    {isAnchoringOriginal
                      ? "Submitting Hash to CertificateRegistry..."
                      : originalAnchorResult
                      ? "Document Already Anchored"
                      : "Anchor Document Hash On-Chain"}
                  </span>
                </button>
              </div>

              {/* Status / Receipt Column */}
              <div className="lg:col-span-6 bg-[#FAF9FD] rounded-[28px] border border-[#EAE6F5] p-6 sm:p-8 flex flex-col justify-between min-h-[380px]">
                {originalAnchorResult ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#ECEAF5]">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                          originalAnchorResult.isRevoked ? "text-amber-600" : "text-emerald-600"
                        }`}
                      >
                        {originalAnchorResult.isRevoked ? (
                          <>
                            <AlertTriangle className="w-4 h-4" /> Revoked On-Chain
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4" /> Anchored in Smart Contract
                          </>
                        )}
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white border text-[#6C47D9]">
                        Block #{originalAnchorResult.blockNumber}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs text-[#7A7C95]">Original Document:</div>
                      <div className="text-lg font-bold text-[#0D0E22]">{originalAnchorResult.fileName}</div>
                      <div className="text-xs text-[#555773]">
                        Size: {(originalAnchorResult.fileSize / 1024).toFixed(1)} KB &middot; Never modified
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="text-[#7A7C95]">Anchored SHA-256 Digest:</div>
                      <div className="font-mono text-[11px] p-2 rounded-xl bg-white border break-all text-[#4B4D66]">
                        {originalAnchorResult.sha256}
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="text-[#7A7C95]">Transaction Hash:</div>
                      <div className="font-mono text-[11px] p-2 rounded-xl bg-white border break-all text-[#4B4D66]">
                        {originalAnchorResult.txHash}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#EAE6F5] text-xs text-[#7A7C95] space-y-1">
                      <div className="font-bold text-[#0D0E22]">Important Note:</div>
                      <p>
                        Your original PDF was <strong>not modified or re-saved</strong>. Retain your original file.
                        Anyone with the original file can drop it in the verifier to confirm authenticity.
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#ECEAF5] flex flex-col gap-2">
                      <button
                        onClick={handleDownloadReceipt}
                        className="w-full py-2.5 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Cryptographic Receipt (JSON)</span>
                      </button>

                      <div className="flex gap-2">
                        <Link
                          href={`/verify?hash=${originalAnchorResult.sha256}`}
                          className="flex-1 py-2 rounded-full bg-white hover:bg-[#F2EEFC] border border-[#E3DCF8] text-[#6C47D9] text-xs font-semibold text-center transition-colors"
                        >
                          Verify in Verifier &rarr;
                        </Link>

                        {!originalAnchorResult.isRevoked && (
                          <button
                            onClick={handleRevokeOriginal}
                            disabled={isRevokingOriginal}
                            className="py-2 px-4 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {isRevokingOriginal ? "Revoking..." : "Revoke (On-Chain)"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center my-auto py-10">
                    <div className="w-14 h-14 rounded-full bg-[#EFEAFB] text-[#6C47D9] flex items-center justify-center mb-3">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-[#0D0E22]">Awaiting Document Selection</div>
                    <p className="text-xs text-[#7A7C95] max-w-xs mt-1">
                      Select your original PDF on the left. Once hashed, click Anchor to permanently register
                      its cryptographic fingerprint on the blockchain and obtain a downloadable receipt.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: Batch Mode (Multiple PDFs) */}
        {/* ------------------------------------------------------------- */}
        {tab === "batch" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Drop Multiple PDFs */}
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-lg font-bold text-[#0D0E22]">Select Multiple Original PDFs</h2>
                <p className="text-xs text-[#7A7C95]">
                  Select multiple PDF files at once. Every document is hashed client-side in your browser.
                  The Merkle tree is computed locally with zero files uploaded.
                </p>

                <label className="border-2 border-dashed border-[#DCD5F2] hover:border-[#8752E8] bg-[#FAF8FE] hover:bg-[#F5F0FD] rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                  <input
                    type="file"
                    multiple
                    accept=".pdf"
                    onChange={handleMultiplePdfsSelect}
                    className="hidden"
                  />
                  <FolderArchive className="w-10 h-10 text-[#6C47D9] mb-2" />
                  <span className="text-sm font-bold text-[#0D0E22]">
                    {batchFiles.length > 0
                      ? `${batchFiles.length} PDF files selected`
                      : "Click to Select Multiple PDF Files"}
                  </span>
                  <span className="text-xs text-[#7A7C95] mt-1">
                    Hold Ctrl / Cmd to select an entire cohort of diplomas
                  </span>
                </label>

                {batchError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {batchError}
                  </div>
                )}

                {batchMerkleRoot && (
                  <div className="space-y-3 pt-2">
                    <button
                      onClick={handleAnchorBatchOnChain}
                      disabled={isAnchoringBatch || batchProofBundle?.isAnchored}
                      className="w-full py-3 px-6 rounded-full bg-[#0E9F6E] hover:bg-[#057A55] text-white text-sm font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      {isAnchoringBatch
                        ? "Anchoring Merkle Root On-Chain..."
                        : batchProofBundle?.isAnchored
                        ? "Batch Anchored Successfully"
                        : "Anchor Merkle Root On-Chain (O(1) Gas)"}
                    </button>

                    {batchProofBundle?.isAnchored && (
                      <button
                        onClick={handleDownloadProofBundle}
                        className="w-full py-2.5 px-4 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Proof Bundle (JSON)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Merkle Tree & Leaves Preview */}
              <div className="lg:col-span-7 bg-[#FAF9FD] rounded-[28px] border border-[#EAE6F5] p-6 sm:p-8">
                <div className="flex items-center justify-between pb-4 border-b border-[#ECEAF5]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7A7C95]">
                    Cohort Documents ({batchLeaves.length})
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFEAFB] text-[#6C47D9]">
                    O(1) Merkle Tree
                  </span>
                </div>

                <div className="mt-4 space-y-2 max-h-[280px] overflow-y-auto">
                  {batchLeaves.length > 0 ? (
                    batchLeaves.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-white border border-[#EBE8F5] flex items-center justify-between text-xs"
                      >
                        <div className="truncate max-w-[200px]">
                          <span className="font-bold text-[#0D0E22] block truncate">{item.fileName}</span>
                          <span className="text-[11px] text-[#7A7C95]">
                            {(item.fileSize / 1024).toFixed(1)} KB
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#6C47D9] font-mono text-[11px] truncate max-w-[130px]">
                            {item.leafHash}
                          </span>
                          {item.verificationUrl && (
                            <Link
                              href={item.verificationUrl}
                              className="p-1 text-[#6C47D9] hover:text-[#0D0E22]"
                              title="Verify leaf with proof"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-xs text-[#7A7C95]">
                      No PDF files selected. Select multiple PDFs on the left to compute hashes.
                    </div>
                  )}
                </div>

                {batchMerkleRoot && (
                  <div className="mt-6 pt-4 border-t border-[#ECEAF5] space-y-2 text-xs">
                    <span className="font-bold text-[#0D0E22] block">Computed Merkle Root:</span>
                    <div className="font-mono text-[11px] p-2.5 rounded-xl bg-white border border-[#E3DCF8] text-[#4B4D66] break-all">
                      {batchMerkleRoot}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: Sample Generator (Demo / Testing Only) */}
        {/* ------------------------------------------------------------- */}
        {tab === "sample-generator" && (
          <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
            <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong>Sample Certificate Generator (Testing / Evaluation Only):</strong>
                <p className="mt-0.5">
                  This generator creates a synthetic PDF certificate on the fly, computes its exact SHA-256 hash, and
                  anchors it into CertificateRegistry. For real institutional deployments, use the <strong>Anchor Existing Document</strong> tab.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form onSubmit={handleGenerateSample} className="lg:col-span-6 space-y-4">
                <h2 className="text-lg font-bold text-[#0D0E22]">Sample Candidate Details</h2>

                <div>
                  <label className="text-xs font-semibold text-[#7A7C95] block mb-1">
                    Student Full Name:
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleStudentName}
                    onChange={(e) => setSampleStudentName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-sm font-semibold text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#7A7C95] block mb-1">
                    Degree / Qualification Title:
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleDegree}
                    onChange={(e) => setSampleDegree(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-sm font-semibold text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#7A7C95] block mb-1">
                    Accredited Institution:
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleInstitution}
                    onChange={(e) => setSampleInstitution(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-sm font-semibold text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#7A7C95] block mb-1">
                    Classification / Honors:
                  </label>
                  <input
                    type="text"
                    required
                    value={sampleGrade}
                    onChange={(e) => setSampleGrade(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-sm font-semibold text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isGeneratingSample}
                  className="w-full py-3 px-6 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-sm font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#C496FF]" />
                  <span>{isGeneratingSample ? "Generating & Anchoring Sample..." : "Generate Sample & Anchor"}</span>
                </button>
              </form>

              <div className="lg:col-span-6 bg-[#FAF9FD] rounded-[28px] border border-[#EAE6F5] p-6 sm:p-8 flex flex-col justify-between min-h-[380px]">
                {generatedSample ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#ECEAF5]">
                      <span className="text-xs font-bold text-emerald-600 uppercase flex items-center gap-1.5">
                        <Check className="w-4 h-4" /> Sample Anchored On-Chain
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white border text-[#6C47D9]">
                        Block #{generatedSample.blockNumber}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs text-[#7A7C95]">Candidate:</div>
                      <div className="text-lg font-bold text-[#0D0E22]">{generatedSample.certData.studentName}</div>
                      <div className="text-sm font-medium text-[#555773]">{generatedSample.certData.degree}</div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="text-[#7A7C95]">SHA-256 Digest:</div>
                      <div className="font-mono text-[11px] p-2 rounded-xl bg-white border break-all text-[#4B4D66]">
                        {generatedSample.certHash}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ECEAF5] space-y-2">
                      <button
                        onClick={() => {
                          const url = URL.createObjectURL(generatedSample.blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = generatedSample.fileName;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="w-full py-2.5 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Generated Sample PDF</span>
                      </button>

                      <Link
                        href="/verify"
                        className="block w-full py-2 rounded-full bg-white hover:bg-[#F2EEFC] border border-[#E3DCF8] text-[#6C47D9] text-xs font-semibold text-center transition-colors"
                      >
                        Open in Verifier &rarr;
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center my-auto py-10">
                    <div className="w-14 h-14 rounded-full bg-[#EFEAFB] text-[#6C47D9] flex items-center justify-center mb-3">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-[#0D0E22]">Awaiting Generation</div>
                    <p className="text-xs text-[#7A7C95] max-w-xs mt-1">
                      Fill out the sample fields to generate a test PDF and anchor its exact hash on-chain.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
