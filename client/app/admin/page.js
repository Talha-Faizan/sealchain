"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import {
  ShieldAlert,
  Building2,
  Lock,
  PauseCircle,
  PlayCircle,
  ExternalLink,
  Plus,
  Check,
  AlertTriangle,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  getContractAddresses,
  getRegistryStatus,
  getIssuerRecord,
  NETWORKS,
} from "@/lib/web3/contracts";

export default function AdminPage() {
  const [registryState, setRegistryState] = useState({
    connected: false,
    chainId: 31337,
    isPaused: false,
  });
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState({});

  // Real on-chain issuer records
  const [issuers, setIssuers] = useState([]);
  const [searchIssuerAddress, setSearchIssuerAddress] = useState("");
  const [searchedIssuer, setSearchedIssuer] = useState(null);
  const [searching, setSearching] = useState(false);

  // New issuer form
  const [newIssuerAddress, setNewIssuerAddress] = useState("");
  const [newIssuerMetadata, setNewIssuerMetadata] = useState("");
  const [actionNotice, setActionNotice] = useState(null);

  const KNOWN_DEFAULT_ISSUERS = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Local deployer/admin
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Seeded secondary issuer
  ];

  const refreshState = async () => {
    setLoading(true);
    try {
      const addrs = getContractAddresses();
      setAddresses(addrs);

      const status = await getRegistryStatus();
      setRegistryState(status);

      // Fetch on-chain status of known default issuers
      const loadedIssuers = [];
      for (const addr of KNOWN_DEFAULT_ISSUERS) {
        try {
          const rec = await getIssuerRecord(addr);
          if (rec.status > 0 || rec.metadataURI) {
            loadedIssuers.push(rec);
          }
        } catch (e) {
          // address not found or contract unreachable
        }
      }
      setIssuers(loadedIssuers);
    } catch (err) {
      console.error("Admin refresh error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshState();
  }, []);

  const handleLookupIssuer = async (e) => {
    e.preventDefault();
    if (!searchIssuerAddress.trim()) return;
    setSearching(true);
    setSearchedIssuer(null);
    try {
      const record = await getIssuerRecord(searchIssuerAddress.trim());
      setSearchedIssuer(record);
    } catch (err) {
      setSearchedIssuer({
        address: searchIssuerAddress,
        error: "Not registered or contract call failed",
        status: 0,
        statusLabel: "Inactive / Not Found",
      });
    } finally {
      setSearching(false);
    }
  };

  const handleAddIssuer = async (e) => {
    e.preventDefault();
    if (!newIssuerAddress.trim()) return;
    setActionNotice({
      type: "info",
      message: `To anchor new issuer ${newIssuerAddress.slice(0, 10)}... on-chain, invoke addIssuer(address, metadataURI) via the multi-sig admin wallet.`,
    });
  };

  const networkName =
    registryState.chainId === 31337
      ? "Local Hardhat Node"
      : registryState.chainId === 80002
      ? "Polygon Amoy Testnet"
      : registryState.chainId === 11155111
      ? "Ethereum Sepolia"
      : `EVM Chain ID ${registryState.chainId || "Unknown"}`;

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#0D0E22] flex flex-col justify-between selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
      <Navbar onOpenSearch={() => {}} onOpenVerifier={() => {}} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EFEAFB] text-[#6C47D9] text-xs font-semibold uppercase tracking-wider mb-3">
            <ShieldAlert className="w-3.5 h-3.5" />
            Registry Governance & Administration
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E22]">
            Platform Admin <span className="text-gradient-purple">Console</span>
          </h1>
          <p className="mt-3 text-base text-[#555773]">
            Inspect live smart contract parameters, verify institutional whitelist status on-chain,
            and monitor circuit-breaker emergency controls.
          </p>
        </div>

        {/* Emergency Circuit Breaker & Status Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="p-6 rounded-[28px] bg-white border border-[#EAE6F5] shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-[#7A7C95] uppercase">Connected Network</div>
              <div className="text-2xl font-bold text-[#0D0E22] mt-1">{networkName}</div>
              <div className="text-xs text-emerald-600 font-semibold mt-0.5">
                Chain ID: {registryState.chainId} &middot; {registryState.connected ? "Active RPC" : "Offline / Unreachable"}
              </div>
            </div>
            <div className="text-xs text-[#7A7C95] mt-4 font-mono truncate">
              RPC: {process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545"}
            </div>
          </div>

          <div className="p-6 rounded-[28px] bg-white border border-[#EAE6F5] shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-[#7A7C95] uppercase">Emergency Pause Status</div>
              <div className="text-2xl font-bold text-[#0D0E22] mt-1">
                {registryState.isPaused ? "CONTRACT PAUSED" : "OPERATIONAL"}
              </div>
              <div className={`text-xs font-semibold mt-0.5 ${registryState.isPaused ? "text-red-600" : "text-emerald-600"}`}>
                {registryState.isPaused ? "All new issuances halted on-chain" : "Registry active and accepting batches"}
              </div>
            </div>
            <button
              onClick={refreshState}
              className="mt-4 py-2 px-4 rounded-full text-xs font-bold bg-[#FAF9FD] hover:bg-[#F2EEFC] text-[#0D0E22] border border-[#EAE6F5] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh On-Chain State</span>
            </button>
          </div>

          <div className="p-6 rounded-[28px] bg-[#1D1E38] text-white border border-white/10 shadow-xl flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-[#9F75FF] uppercase">Active Smart Contracts</div>
              <div className="text-2xl font-bold text-white mt-1">CertificateRegistry</div>
              <div className="text-xs text-[#A5A6C2] mt-0.5">ERC-5192 Soulbound Enabled</div>
            </div>
            <div className="text-xs text-[#A5A6C2] mt-4 font-mono truncate">
              {addresses.CertificateRegistry || "Loading..."}
            </div>
          </div>
        </div>

        {/* Action Notice */}
        {actionNotice && (
          <div className="mb-6 p-4 rounded-2xl bg-[#EFEAFB] border border-[#D5D0F8] text-xs text-[#3B1F8C] flex items-center justify-between">
            <span>{actionNotice.message}</span>
            <button
              onClick={() => setActionNotice(null)}
              className="text-xs font-bold ml-2 underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Institution Whitelist Management */}
        <div className="rounded-[32px] sm:rounded-[40px] bg-white border border-[#EAE6F5] p-6 sm:p-10 shadow-[0_20px_60px_-15px_rgba(25,20,55,0.06)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#ECEAF5]">
            <div>
              <h2 className="text-xl font-bold text-[#0D0E22]">On-Chain Accredited Institution Whitelist</h2>
              <p className="text-xs sm:text-sm text-[#7A7C95] mt-0.5">
                Records queried directly from IssuerRegistry ({addresses.IssuerRegistry || "Loading..."}).
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#ECEAF5] text-[#7A7C95] text-xs uppercase font-semibold">
                  <th className="pb-3">Issuer Address</th>
                  <th className="pb-3">Metadata URI</th>
                  <th className="pb-3">Registered Date</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAF5]">
                {issuers.length > 0 ? (
                  issuers.map((issuer, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF9FD] transition-colors">
                      <td className="py-4 font-mono text-xs text-[#0D0E22] font-bold">{issuer.address}</td>
                      <td className="py-4 font-mono text-xs text-[#555773] truncate max-w-xs">{issuer.metadataURI || "—"}</td>
                      <td className="py-4 text-[#555773]">{issuer.registeredAt || "Seeded Genesis"}</td>
                      <td className="py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            issuer.status === 1
                              ? "bg-emerald-100 text-emerald-700"
                              : issuer.status === 2
                              ? "bg-red-100 text-red-700"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {issuer.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#7A7C95] text-xs">
                      {loading ? "Querying on-chain issuers..." : "No authorized issuers found on current contract."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Search/Query Specific Issuer */}
          <form onSubmit={handleLookupIssuer} className="mt-8 pt-6 border-t border-[#ECEAF5]">
            <h3 className="text-sm font-bold text-[#0D0E22] mb-2">Query Issuer Status by Address</h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter 0x address to check on-chain authorization..."
                value={searchIssuerAddress}
                onChange={(e) => setSearchIssuerAddress(e.target.value)}
                className="flex-1 px-4 py-2 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-xs font-mono text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
              />
              <button
                type="submit"
                disabled={searching}
                className="py-2 px-5 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{searching ? "Checking..." : "Inspect"}</span>
              </button>
            </div>

            {searchedIssuer && (
              <div className="mt-3 p-3.5 rounded-xl bg-[#FAF8FE] border border-[#E3DCF8] text-xs">
                <div className="font-bold text-[#0D0E22]">Result for {searchedIssuer.address}:</div>
                <div className="mt-1 flex gap-4 text-[#555773]">
                  <span>Status: <strong className="text-[#0D0E22]">{searchedIssuer.statusLabel}</strong></span>
                  {searchedIssuer.metadataURI && <span>Metadata: <span className="font-mono">{searchedIssuer.metadataURI}</span></span>}
                  {searchedIssuer.registeredAt && <span>Registered: {searchedIssuer.registeredAt}</span>}
                </div>
              </div>
            )}
          </form>

          {/* Add New Whitelisted Issuer Notice */}
          <form onSubmit={handleAddIssuer} className="mt-8 pt-6 border-t border-[#ECEAF5]">
            <h3 className="text-sm font-bold text-[#0D0E22] mb-1">Whitelist New Academic Body</h3>
            <p className="text-xs text-[#7A7C95] mb-3">
              Only the contract owner/admin role can commit new issuers to the IssuerRegistry.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  placeholder="Metadata URI (e.g. ipfs://Qm...)"
                  value={newIssuerMetadata}
                  onChange={(e) => setNewIssuerMetadata(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-xs font-semibold text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                />
              </div>

              <div className="sm:col-span-5">
                <input
                  type="text"
                  required
                  placeholder="Institution Wallet Address (0x...)"
                  value={newIssuerAddress}
                  onChange={(e) => setNewIssuerAddress(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-[#FAF9FD] border border-[#D5D0F8] text-xs font-mono text-[#0D0E22] focus:outline-none focus:ring-2 focus:ring-[#8752E8]"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2 px-4 rounded-full bg-[#0D0E22] hover:bg-[#1E1F3D] text-white text-xs font-semibold transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer onOpenVerifier={() => {}} onScrollToDemo={() => {}} />
    </div>
  );
}
