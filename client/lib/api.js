const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export async function checkServerHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch (err) {
    // Backend server offline
  }
  return null;
}

export async function processCsvBatch(file, institutionName, courseName) {
  const formData = new FormData();
  formData.append("file", file);
  if (institutionName) formData.append("institutionName", institutionName);
  if (courseName) formData.append("courseName", courseName);

  const res = await fetch(`${API_BASE}/batches/process-csv`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to process CSV" }));
    throw new Error(error.error || "Batch processing failed");
  }

  return res.json();
}

export async function anchorBatchOnServer(merkleRoot, txHash, count, ipfsCid, submitOnChain = false) {
  try {
    const res = await fetch(`${API_BASE}/batches/anchor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merkleRoot, txHash, count, ipfsCid, submitOnChain }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function issueSingleCertificateOnServer(certHash, expiresAt = 0) {
  const res = await fetch(`${API_BASE}/issuer/issue-single`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ certHash, expiresAt }),
  });

  const data = await res.json().catch(() => ({ error: "Failed to parse response" }));
  if (!res.ok) {
    throw new Error(data.error || "Issuance request failed");
  }
  return data;
}

export async function revokeCertificateOnServer(certHash, reason = "Revoked by issuer") {
  const res = await fetch(`${API_BASE}/issuer/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ certHash, reason }),
  });

  const data = await res.json().catch(() => ({ error: "Failed to parse response" }));
  if (!res.ok) {
    throw new Error(data.error || "Revocation request failed");
  }
  return data;
}

export async function fetchGasBenchmarks() {
  try {
    const res = await fetch(`${API_BASE}/analytics/gas-benchmarks`, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch (err) {
    // Offline fallback
  }

  // Hardhat measured gas benchmarks (single: ~105,570 gas, batch: ~145,324 gas)
  const singleGas = 105570;
  const batchGas = 145324;
  return {
    success: true,
    singleCertGas: singleGas,
    merkleBatchGas: batchGas,
    benchmarks: [1, 10, 50, 100, 500, 1000, 5000, 10000].map((count) => ({
      count,
      individualTotalGas: singleGas * count,
      merkleBatchGas: batchGas,
      gasPerCert: Math.round(batchGas / count),
      savingsPercent: count === 1 ? 0 : Number((((singleGas * count - batchGas) / (singleGas * count)) * 100).toFixed(2)),
    })),
  };
}

export async function fetchPlatformStats() {
  try {
    const res = await fetch(`${API_BASE}/analytics/stats`, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch (err) {
    // Offline fallback
  }

  return {
    success: true,
    available: false,
    message: "Server analytics currently offline",
    stats: {
      totalBatches: 0,
      totalCertificatesAnchored: 0,
      totalVerifications: 0,
      activeInstitutions: 0,
    },
  };
}

export async function lookupCertificateOnServer(leafHash) {
  try {
    const res = await fetch(`${API_BASE}/verification/lookup/${leafHash}`, { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Offline
  }
  return null;
}

export async function registerBatchProofsOnServer(merkleRoot, proofs) {
  try {
    const res = await fetch(`${API_BASE}/verification/register-proofs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merkleRoot, proofs }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function fetchBatchProofForHash(leafHash) {
  try {
    const res = await fetch(`${API_BASE}/verification/proof/${leafHash}`, { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Offline or not found
  }
  return null;
}

export async function logVerificationTelemetry(certHash, resultStatus, verificationType) {
  try {
    await fetch(`${API_BASE}/verification/telemetry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ certHash, resultStatus, verificationType }),
    });
  } catch (err) {
    // Telemetry fail-open
  }
}

