-- ==============================================================
-- SealChain Database Schema (PostgreSQL / Supabase)
-- Implements PRD Section 10: Off-Chain Data Model
-- ==============================================================

-- Enable UUID extension if available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Institutions (Issuing entities)
CREATE TABLE IF NOT EXISTS institutions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet VARCHAR(42) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    metadata_cid VARCHAR(100),
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PENDING')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Batches (Anchored Merkle batches)
CREATE TABLE IF NOT EXISTS batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_id UUID REFERENCES institutions(id) ON DELETE CASCADE,
    merkle_root VARCHAR(66) UNIQUE NOT NULL,
    tx_hash VARCHAR(66),
    count INTEGER NOT NULL,
    ipfs_cid VARCHAR(100),
    status VARCHAR(20) DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'ANCHORED', 'FAILED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Certificates (Issued credentials metadata)
-- PII stays off-chain! Salt is encrypted using AES-256
CREATE TABLE IF NOT EXISTS certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    institution_id UUID REFERENCES institutions(id) ON DELETE CASCADE,
    student_ref VARCHAR(100) NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255) NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    grade VARCHAR(20),
    issue_date DATE NOT NULL,
    expiry_date DATE,
    leaf_hash VARCHAR(66) UNIQUE NOT NULL,
    salt_encrypted TEXT NOT NULL,
    pdf_cid VARCHAR(100),
    claim_token_hash VARCHAR(66) UNIQUE,
    claimed_by_wallet VARCHAR(42),
    status VARCHAR(20) DEFAULT 'VALID' CHECK (status IN ('VALID', 'REVOKED', 'EXPIRED')),
    revocation_reason TEXT,
    revocation_tx VARCHAR(66),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Signatory Approvals (Multi-sig workflow: e.g. HOD + Registrar via EIP-712)
CREATE TABLE IF NOT EXISTS signatory_approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    batch_id UUID REFERENCES batches(id) ON DELETE CASCADE,
    signer VARCHAR(42) NOT NULL,
    role VARCHAR(50) NOT NULL, -- e.g. 'HOD', 'REGISTRAR'
    signature TEXT NOT NULL,
    signed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(batch_id, signer)
);

-- 5. Audit Logs (Tamper-evident system actions)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor VARCHAR(42) NOT NULL,
    action VARCHAR(100) NOT NULL,
    payload_hash VARCHAR(66) NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Verification Events (Anonymous counters and telemetry)
-- Note: PRD explicitly forbids storing verifier identity for privacy
CREATE TABLE IF NOT EXISTS verification_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cert_hash VARCHAR(66) NOT NULL,
    result_status VARCHAR(25) NOT NULL, -- 'VALID', 'REVOKED', 'EXPIRED', 'ISSUER_SUSPENDED', 'TAMPERED'
    verification_type VARCHAR(20) DEFAULT 'FILE_DROP' CHECK (verification_type IN ('FILE_DROP', 'QR_SCAN', 'URL_PARAM', 'API')),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_certificates_leaf_hash ON certificates(leaf_hash);
CREATE INDEX IF NOT EXISTS idx_certificates_student_email ON certificates(student_email);
CREATE INDEX IF NOT EXISTS idx_batches_merkle_root ON batches(merkle_root);
CREATE INDEX IF NOT EXISTS idx_institutions_wallet ON institutions(wallet);
CREATE INDEX IF NOT EXISTS idx_verification_events_cert_hash ON verification_events(cert_hash);
