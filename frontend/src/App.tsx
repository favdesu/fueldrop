import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr, formatUSDC } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "drop", type: "function", stateMutability: "payable", inputs: [{ name: "to", type: "address" }, { name: "note", type: "string" }], outputs: [] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "froms", type: "address[]" }, { name: "tos", type: "address[]" }, { name: "amounts", type: "uint256[]" }, { name: "notes", type: "string[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getSentIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getReceivedIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalSent", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalReceived", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "globalTotal", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#f472b6";
const QUICK_AMOUNTS = [0.001, 0.005, 0.01, 0.05];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "drop">("feed");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("0.001");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: globalTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "globalTotal" });
  const { data: recent, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });
  const { data: mySent } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalSent", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalReceived", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setTo(""); setNote(""); setAmount("0.001"); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  function doDrop() {
    writeContract({ address: ADDR, abi: ABI, functionName: "drop", args: [to as `0x${string}`, note], value: parseEther(amount) }, { onSuccess: h => setTxHash(h) });
  }

  const froms = (recent as any)?.[0] ?? [];
  const tos = (recent as any)?.[1] ?? [];
  const amounts = (recent as any)?.[2] ?? [];
  const notes = (recent as any)?.[3] ?? [];
  const timestamps = (recent as any)?.[4] ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>⛽ FuelDrop</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} drops • {formatUSDC(globalTotal ?? BigInt(0))} USDC sent</div>
          </div>
          <ConnectButton />
        </div>

        {address && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>You sent</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: ACCENT }}>{formatUSDC(mySent ?? BigInt(0))}</div>
            </div>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>You received</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#22c55e" }}>{formatUSDC(myReceived ?? BigInt(0))}</div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "drop"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "feed" ? "Live Feed" : "Drop USDC"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            {froms.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No drops yet. Be the first to fuel someone!</div>
            ) : (
              froms.map((_: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 8, borderLeft: `3px solid ${ACCENT}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div style={{ fontSize: 13, color: "#e2e8f0" }}>
                      <span style={{ color: ACCENT }}>{shortAddr(froms[i])}</span>
                      <span style={{ color: "#64748b" }}> → </span>
                      <span style={{ color: "#86efac" }}>{shortAddr(tos[i])}</span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#4ade80" }}>+{formatUSDC(amounts[i])} USDC</span>
                  </div>
                  {notes[i] && <div style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic" }}>"{notes[i]}"</div>}
                  <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{formatDistanceToNow(Number(timestamps[i]))}</div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "drop" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to drop USDC</div> : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Recipient</div>
                  <input value={to} onChange={e => setTo(e.target.value)} placeholder="0x... address" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Amount (USDC)</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                    {QUICK_AMOUNTS.map(a => (
                      <button key={a} onClick={() => setAmount(String(a))} style={{ flex: 1, padding: "6px 4px", borderRadius: 6, border: "2px solid", borderColor: amount === String(a) ? ACCENT : "#334155", background: amount === String(a) ? ACCENT + "22" : "transparent", color: amount === String(a) ? ACCENT : "#64748b", cursor: "pointer", fontSize: 11, fontWeight: 600 }}>
                        {a}
                      </button>
                    ))}
                  </div>
                  <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="Custom amount" type="number" step="0.0001" min="0" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Message (optional)</div>
                  <input value={note} onChange={e => setNote(e.target.value)} placeholder="Keep it up, you're amazing!" maxLength={100} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <button onClick={doDrop} disabled={!to || !amount || isPending} style={{ width: "100%", padding: 12, background: to && amount ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: to && amount ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Dropping..." : isSuccess ? "✅ Dropped!" : `⛽ Drop ${amount || "0"} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
