<div align="center">

<img src=".github/assets/sealchain-hero.gif" alt="SealChain — Trustless Credential Verification Protocol" width="100%" />

<br />

[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=for-the-badge&logo=solidity)](https://soliditylang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![OpenZeppelin](https://img.shields.io/badge/OpenZeppelin-v5.0.2-4E5EE4?style=for-the-badge&logo=openzeppelin)](https://www.openzeppelin.com/)
[![ERC-5192](https://img.shields.io/badge/Standard-ERC--5192%20Soulbound-7852FF?style=for-the-badge)](https://eips.ethereum.org/EIPS/eip-5192)
[![ERC-2771](https://img.shields.io/badge/MetaTx-ERC--2771%20Gasless-10B981?style=for-the-badge)](https://eips.ethereum.org/EIPS/eip-2771)
[![License: All Rights Reserved](https://img.shields.io/badge/License-All%20Rights%20Reserved-DC2626?style=for-the-badge)](./LICENSE)

<h3>Tamper-Proof Academic &amp; Professional Credentials with O(1) Merkle Batching, Zero On-Chain PII, and Instant Browser Verification</h3>

[Architecture](#-system-architecture) • [Live Tamper Flow](#-live-tamper-detection) • [Gas Economics](#-o1-merkle-batch-economics) • [Portal Routes](#-application-portals) • [Quick Start](#-quick-start)

</div>

---

## 📌 Overview

**SealChain** is a full-stack decentralized application (dApp) enabling universities, training academies, and licensing bodies to issue **cryptographically verifiable credentials** whose authenticity can be checked by anyone in **seconds**—without contacting the issuer or trusting a centralized server.

* **O(1) Constant-Gas Issuance:** Anchor **10 to 10,000+ certificates** in a single transaction (`145,324` gas flat via Merkle roots).
* **Zero On-Chain PII:** Only 32-byte salted cryptographic hashes live on-chain. Sensitive student data stays off-chain with **AES-256-GCM encrypted salts**, enabling mathematical right-to-erasure (**GDPR / India DPDP Act 2023**).
* **Zero-Upload Verification:** Employers drop a PDF onto `/verify`; the browser computes the **SHA-256** digest locally via the **Web Crypto API** and reads public EVM RPC nodes directly—working even if SealChain's backend is offline.
* **Non-Transferable Credentials:** Students claim **ERC-5192** locked Soulbound Tokens (`locked(tokenId) == true`) and export **W3C Verifiable Credentials (JSON-LD)**.
* **Gasless Institutional UX:** Powered by an **ERC-2771** trusted forwarder and rate-limited relayer (`10 req/min`), plus **EIP-712** multi-signatory batch approvals (HOD + Registrar).

---

## 🎬 Live Tamper Detection

> Edit a single digit (e.g., CGPA `8.90` &rarr; `9.90`) and watch the cryptographic avalanche effect flip the on-chain verdict from **`VALID`** to **`TAMPERED`** in real time.

<div align="center">
  <img src=".github/assets/sealchain-flow.gif" alt="SealChain Live Tamper Detection Flow" width="92%" />
</div>

---

## 🏗️ System Architecture

```mermaid
graph TD
    Admin["Platform Admin (/admin)"] -->|"Whitelist / Suspend / Pause"| IR["IssuerRegistry.sol"]
    Issuer["Institution / Registrar (/issuer)"] -->|"Upload CSV or PDF"| API["Express API & Merkle Engine"]
    Signers["HOD + Registrar"] -->|"EIP-712 M-of-N Signatures"| API
    API -->|"AES-256-GCM Encrypted Salts"| DB[("PostgreSQL")]
    API -->|"Pin Batch Bundle"| IPFS["Pinata IPFS"]
    API -->|"ERC-2771 Gasless Meta-Tx"| FWD["SealChainForwarder.sol"]
    FWD -->|"issueBatch(root, count, cid)"| CR["CertificateRegistry.sol"]
    Issuer -->|"Mint Locked Credential"| SC["SoulboundCertificate.sol (ERC-5192)"]
    Student["Student (/student)"] -->|"Holds SBT & Exports W3C VC"| SC
    Verifier["Employer / Verifier (/verify)"] -->|"Browser Web Crypto SHA-256"| RPC["Public EVM RPC Node"]
    RPC -->|"Trustless Read"| CR
```

### Core Smart Contracts (`contracts/contracts/`)

| Contract | Standard / Primitives | Responsibility |
| :--- | :--- | :--- |
| **`IssuerRegistry.sol`** | OpenZeppelin `AccessControl`, `Pausable` | Admin-governed whitelist (`ISSUER_ROLE`), institution IPFS metadata, instant suspension (`suspendIssuer`), reinstatement, and emergency pause. |
| **`CertificateRegistry.sol`** | OpenZeppelin `MerkleProof`, `ERC2771Context`, `Pausable` | Single (`issue`) and Merkle batch (`issueBatch`) anchoring, expirations, single/leaf revocation (`revoke`, `revokeBatchLeaf`), and trustless `verifyInBatch()` checks. |
| **`SoulboundCertificate.sol`** | `ERC721URIStorage`, `IERC5192` | Non-transferable credential NFT (`locked(tokenId) == true`); overrides `transferFrom` and `safeTransferFrom` to revert with `SoulboundCannotBeTransferred()`. |
| **`SealChainForwarder.sol`** | `ERC2771Forwarder` | Trusted meta-transaction forwarder enabling gasless institutional execution. |
| **`zk/credential_proof.circom`** | Circom 2.1.6 *(Prototype Stub)* | Selective-disclosure threshold circuit (`ThresholdCredentialProof`) demonstrating GPA cutoff proofs without exposing exact grades. |

---

## 📊 O(1) Merkle Batch Economics

Measured via `contracts/scripts/benchmark-gas.js` (single certificate `issue()` = **`105,570 gas`** vs. Merkle batch `issueBatch()` = **`145,324 gas`** flat):

| Batch Size | Individual Minting `O(N)` | Merkle Batch `O(1)` | Gas per Certificate | Gas Reduction |
| :---: | :---: | :---: | :---: | :---: |
| **1** | 105,570 gas | 145,324 gas | 145,324 gas | Baseline *(uses `issue()`)* |
| **10** | 1,055,700 gas | 145,324 gas | 14,532 gas | **86.23%** |
| **100** | 10,557,000 gas | 145,324 gas | 1,453 gas | **98.62%** |
| **1,000** | 105,570,000 gas | 145,324 gas | 145 gas | **99.86%** |
| **10,000** | 1,055,700,000 gas | 145,324 gas | 15 gas | **99.99%** |

---

## 🖥️ Application Portals

| Route | Role | Key Capabilities |
| :--- | :--- | :--- |
| **`/`** | Public Landing | Interactive overview with hero certificate dropzone. |
| **`/verify`** | Employer / Verifier | Drag-and-drop PDF verification (local Web Crypto SHA-256), QR/URL Merkle proof verification (`?leaf=...&root=...&proof=...`), and direct RPC fallback. |
| **`/issuer`** | Institution / Registrar | CSV batch builder (up to 10,000 rows), canonical salting, EIP-712 multi-sig approvals, original document SHA-256 anchoring, QR-embedded PDF generation, and revocation. |
| **`/student`** | Credential Holder | Inspect **ERC-5192** locked Soulbound Tokens, download verifiable PDFs, and export **W3C Verifiable Credentials (JSON-LD)**. |
| **`/tamper-demo`** | Live Playground | Interactive bit-level tamper demonstration showing hash divergence from **VALID** to **TAMPERED**. |
| **`/analytics`** | Economics Dashboard | Interactive `O(1)` vs `O(N)` gas calculator (`10`–`10,000` certs) and live PostgreSQL platform telemetry. |
| **`/admin`** | Platform Governance | Whitelist, suspend, or reinstate issuing institution wallets and trigger emergency contract pauses. |

---

## 📂 Repository Structure

```text
SealChain/
├── contracts/                  # Solidity contracts, Hardhat scripts, gas benchmarks & unit tests
│   ├── contracts/              # IssuerRegistry, CertificateRegistry, SoulboundCertificate, Forwarder, ZK stub
│   ├── scripts/                # deploy.js, seed.js, benchmark-gas.js, test-flow.js
│   └── test/                   # Hardhat unit & security tests
├── server/                     # Node.js / Express API, ERC-2771 Relayer & Event Indexer
│   ├── src/controllers/        # batch, verification, analytics, relayer, issuer controllers
│   ├── src/services/           # canonical-hash, merkle, pdf (QR), ipfs (Pinata), relayer
│   ├── src/database/           # PostgreSQL schema.sql & migration runner
│   └── src/indexer/            # On-chain event listener syncing to Postgres
├── client/                     # Next.js 16 (App Router, Tailwind CSS, viem, Web Crypto API)
│   ├── app/                    # /, /verify, /issuer, /student, /tamper-demo, /analytics, /admin
│   ├── components/             # Modular landing & UI components
│   └── lib/                    # Contract ABIs, client-side crypto/Merkle & API client
├── .github/workflows/          # CI workflows for contracts, backend & frontend
├── docker-compose.yml          # Full-stack local orchestration (Postgres, Hardhat, Server, Client)
└── package.json                # Root workspace orchestrator scripts
```

---

## ⚡ Quick Start

### Option A — One-Command Docker Stack
```bash
docker compose up -d
```

### Option B — Local Development

<details>
<summary><strong>1. Configure Environment Templates</strong></summary>

Copy the example environment files and populate your local values (never commit `.env` files):

```bash
cp contracts/.env.example contracts/.env
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

</details>

<details>
<summary><strong>2. Compile, Test &amp; Deploy Smart Contracts</strong></summary>

```bash
cd contracts
npm install
npm run compile
npm run test
npm run node            # Terminal A: start local Hardhat EVM node
npm run deploy:local    # Terminal B: deploys & syncs deployments.json to client & server
npm run benchmark:gas   # Optional: run empirical O(1) vs O(N) gas benchmark
```

</details>

<details>
<summary><strong>3. Start Backend API, Indexer &amp; Relayer</strong></summary>

```bash
cd server
npm install
npm run migrate         # Initialize PostgreSQL schema
npm run dev             # Runs Express API at http://localhost:5000
```

</details>

<details>
<summary><strong>4. Start Next.js 16 Frontend</strong></summary>

```bash
cd client
npm install
npm run dev             # Runs frontend at http://localhost:3000
```

</details>

---

## 🔐 Security & Privacy Design

* **Zero PII On-Chain:** Public ledgers store only 32-byte `bytes32` hashes and Merkle roots.
* **Anti-Dictionary Salting & Erasure:** Each certificate uses a 32-byte CSPRNG salt stored **AES-256-GCM** encrypted off-chain; deleting the off-chain salt mathematically unlinks the on-chain hash for **GDPR / DPDP Act 2023** erasure requests.
* **EIP-712 Domain Separation:** Batch approvals bind `chainId`, `verifyingContract`, and nonces to prevent cross-chain or replay attacks.
* **Rate-Limited Relayer:** `RelayerService` enforces per-issuer rate limits (`10 requests/minute`) on ERC-2771 sponsored transactions.

### Known Limitations
* **Byte-Exact PDF Matching:** Raw SHA-256 file verification computes a digest over exact binary bytes; re-saving or compressing a PDF in external viewers alters the hash (mitigated via QR-encoded Merkle proof URLs and JSON receipts).
* **Provenance vs. Physical Truth:** On-chain hashes prove issuer identity, timestamp, and bit-level integrity; academic validity relies on institutional vetting via `IssuerRegistry`.
* **Audit Status:** Core primitives use audited `@openzeppelin/contracts` (`v5.0.2`); custom application contracts have not yet undergone an independent commercial security audit.

---

## 🔒 License & Copyright

**Copyright © 2026 Talha. All Rights Reserved.**

This repository and its source code are **proprietary (`UNLICENSED`)**. No permission is granted to copy, modify, redistribute, deploy, or use this codebase commercially without express written authorization from the author. See [LICENSE](./LICENSE) for full terms.
