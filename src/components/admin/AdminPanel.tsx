"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { X, RefreshCw, ShieldCheck } from "lucide-react";
import { inr, dateTime } from "@/lib/format";
import { LoadingButton, PasswordInput, Spinner } from "@/components/ui";

type Row = Record<string, any>;
type Data = { stats: Row; notifications: Row[]; products: Row[]; orders: Row[]; reports: Row[]; users: Row[]; audit: Row[]; ratings: Row[] };
const TABS = ["Overview", "Notifications", "Listings", "Orders", "Ratings", "Reports", "Users", "Settings"] as const;
type Tab = (typeof TABS)[number];
const ORDER_STATUS = ["placed", "packing", "processing", "out_for_delivery", "delivered", "received", "cancelled"];

const tone = (s: string) =>
  ["approved", "delivered", "received", "valid", "active"].includes(s) ? "badge-ok"
  : ["rejected", "cancelled", "removed", "deleted", "fake", "banned"].includes(s) ? "badge-bad"
  : ["pending", "open", "paused"].includes(s) ? "badge-warn" : "badge-info";

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("Overview");
  const [d, setD] = useState<Data | null>(null);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [cur, setCur] = useState("");
  const [nId, setNId] = useState("");
  const [nPw, setNPw] = useState("");
  const [nKey, setNKey] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/data");
    if (r.status === 403) { onClose(); return; }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.stats) { setMsg(j?.error ?? "Could not load admin data. Check the server console."); return; }
    if (j.warnings?.length) setMsg(`Some data could not be loaded: ${j.warnings.join("; ")}`);
    setD(j);
  }, [onClose]);
  useEffect(() => { load(); }, [load]);

  async function act(action: string, id?: string, value?: string, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    const r = await fetch("/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id, value }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.message || j.error || "Done");
    load();
  }
  async function changeCreds() {
    setSaving(true);
    const r = await fetch("/api/admin/credentials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: cur, newId: nId || undefined, newPassword: nPw || undefined, newKey: nKey || undefined }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.message || j.error || "Failed");
    setSaving(false);
    if (r.ok) { setCur(""); setNId(""); setNPw(""); setNKey(""); setTimeout(onClose, 1200); }
  }
  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); onClose(); }

  const f = (s: string) => q.trim() === "" || s.toLowerCase().includes(q.toLowerCase());
  const products = useMemo(() => d?.products.filter((p) => f(`${p.name} ${p.founder?.full_name} ${p.founder?.company}`)) ?? [], [d, q]); // eslint-disable-line
  const orders = useMemo(() => d?.orders.filter((o) => f(`${o.product?.name} ${o.buyer?.full_name} ${o.founder?.full_name} ${o.status}`)) ?? [], [d, q]); // eslint-disable-line
  const ratings = useMemo(() => d?.ratings?.filter((r) => f(`${r.rater?.full_name} ${r.product?.name} ${r.product?.founder?.full_name} ${r.product?.founder?.company}`)) ?? [], [d, q]); // eslint-disable-line
  const users = useMemo(() => d?.users.filter((u) => f(`${u.full_name} ${u.company} ${u.role}`)) ?? [], [d, q]); // eslint-disable-line

  const Btn = ({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) =>
    <button onClick={onClick} className={`${danger ? "btn-danger" : "btn-outline"} btn-sm`}>{children}</button>;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-sand-50" role="dialog" aria-modal="true" data-no-admin>
      <div className="flex items-center justify-between gap-3 bg-brand-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-accent-300" /><span className="font-display text-lg">Admin panel</span></div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="rounded-lg p-2 hover:bg-brand-700" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={logout} className="rounded-lg px-3 py-1.5 text-sm hover:bg-brand-700">Log out</button>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-brand-700" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="flex gap-1 overflow-x-auto border-b border-sand-200 bg-white px-3 py-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t ? "bg-brand-800 text-white" : "text-brand-700 hover:bg-brand-100"}`}>
            {t}{t === "Reports" && d && d.stats.openReports > 0 ? ` (${d.stats.openReports})` : ""}
          </button>
        ))}
      </div>
      {msg && <div className="flex items-center justify-between bg-accent-100 px-4 py-2 text-sm text-accent-700"><span>{msg}</span><button onClick={() => setMsg("")}><X className="h-4 w-4" /></button></div>}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!d ? <p className="flex items-center gap-2.5 text-ink-soft"><Spinner className="h-5 w-5" />Loading admin data</p> : (
          <div className="mx-auto max-w-6xl space-y-4">
            {["Listings", "Orders", "Ratings", "Users"].includes(tab) && <input className="input max-w-sm" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />}

            {tab === "Overview" && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[["Users", d.stats.users], ["Founders", d.stats.founders], ["Listings", d.stats.listings], ["Pending AI review", d.stats.pendingListings], ["Orders", d.stats.orders], ["Open reports", d.stats.openReports], ["Pre-booked value", inr(d.stats.bookedTotal)]].map(([k, v]) => (
                  <div key={String(k)} className="card p-4"><p className="text-xs font-medium text-ink-mute">{k}</p><p className="mt-1 font-display text-2xl text-brand-900">{v}</p></div>
                ))}
              </div>
            )}

            {tab === "Notifications" && (d.notifications.length === 0 ? <p>No notifications.</p> : d.notifications.map((n) => (
              <div key={n.id} className="card flex items-start justify-between gap-3 p-3 text-sm"><span><span className="badge-info mr-2">{n.kind}</span>{n.message}</span><span className="shrink-0 text-xs text-ink-mute">{dateTime(n.created_at)}</span></div>
            )))}

            {tab === "Listings" && products.map((p) => (
              <div key={p.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-brand-900">{p.name} <span className="text-sm font-normal text-ink-mute">· {p.category}</span></p>
                    <p className="text-sm text-ink-soft">By {p.founder?.full_name} ({p.founder?.company}) · {inr(p.demo_price ?? p.price)} · stock {p.qty} · {p.location_text}</p>
                    {p.ai_reason && <p className="mt-1 text-xs text-ink-mute">AI: {p.ai_reason}</p>}
                  </div>
                  <div className="flex gap-1.5"><span className={tone(p.ai_status)}>{p.ai_status}</span><span className={tone(p.status)}>{p.status}</span>{p.founder?.banned && <span className="badge-bad">founder terminated</span>}</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.ai_status !== "approved" && <Btn onClick={() => act("approve_product", p.id)}>Approve</Btn>}
                  {p.ai_status !== "rejected" && <Btn onClick={() => act("reject_product", p.id, "Rejected by admin")}>Reject</Btn>}
                  {p.status === "removed" ? <Btn onClick={() => act("restore_product", p.id)}>Restore</Btn> : <Btn onClick={() => act("remove_product", p.id, undefined, "Remove this listing from public view?")}>Remove</Btn>}
                  <Btn onClick={() => act("warn_user", p.founder_id, undefined, "Send a warning to this founder?")}>Warn founder</Btn>
                  <Btn danger onClick={() => act("ban_user", p.founder_id, undefined, "Terminate this founder and remove all their listings?")}>Terminate founder</Btn>
                  <Btn onClick={() => act("delete_product", p.id, undefined, "Delete this listing? (if it has orders it is only hidden and kept for records)")}>Delete</Btn>
                  <Btn danger onClick={() => act("purge_product", p.id, undefined, "PERMANENTLY delete this listing AND its whole history (orders, reports, ratings, comments, photos)? This cannot be undone.")}>Delete permanently</Btn>
                </div>
              </div>
            ))}

            {tab === "Orders" && orders.map((o) => {
              return (
                <div key={o.id} className="card p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-brand-900">{o.product?.name} × {o.qty} · {inr(o.amount)}</p>
                      <p className="text-ink-soft">Buyer: {o.buyer?.full_name} · Seller: {o.founder?.full_name} ({o.founder?.company})</p>
                      <p className="text-xs text-ink-mute">{o.address} · {o.phone} · {o.distance_km} km · {dateTime(o.created_at)} · #{o.id.slice(0, 8)}</p>
                    </div>
                    <div className="flex gap-1.5"><span className={tone(o.status)}>{o.status.replaceAll("_", " ")}</span></div>
                  </div>
                  {o.status !== "cancelled" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs text-ink-mute">Set status:</span>
                      {ORDER_STATUS.map((s) => <button key={s} disabled={s === o.status} onClick={() => act("set_order_status", o.id, s)} className="btn-outline btn-sm">{s.replaceAll("_", " ")}</button>)}
                    </div>
                  )}
                </div>
              );
            })}

            {tab === "Ratings" && (ratings.length === 0 ? <p>No ratings yet.</p> : ratings.map((r, i) => (
              <div key={`${r.product_id}-${r.user_id}-${i}`} className="card flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div>
                  <p className="font-semibold text-brand-900">{r.rater?.full_name || "A buyer"} rated <span className="text-accent-600">{"★".repeat(r.stars)}<span className="text-brand-200">{"★".repeat(5 - r.stars)}</span></span> ({r.stars}/5)</p>
                  <p className="text-ink-soft">Product: {r.product?.name ?? "-"} · Seller: {r.product?.founder?.full_name} ({r.product?.founder?.company})</p>
                </div>
                <span className="text-xs text-ink-mute">{r.created_at ? dateTime(r.created_at) : ""}</span>
              </div>
            )))}

            {tab === "Reports" && (d.reports.length === 0 ? <p>No reports.</p> : d.reports.map((r) => (
              <div key={r.id} className="card p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold text-brand-900">{r.product?.name ?? "Product"}</p><span className={tone(r.status)}>{r.status}</span></div>
                <p className="mt-1 text-ink-soft">Buyer: {r.buyer?.full_name} {r.buyer?.banned && "(terminated)"} · Seller: {r.founder?.full_name} ({r.founder?.company}) {r.founder?.banned && "(terminated)"}</p>
                <p className="mt-2 rounded-lg bg-sand-100 p-3">{r.reason}</p>
                {Array.isArray(r.images) && r.images.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(r.images as string[]).map((u) => (
                      <a key={u} href={u} target="_blank" rel="noopener noreferrer" title="Open full size">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="Report proof" className="h-24 w-24 rounded-lg border border-sand-200 object-cover" /></a>
                    ))}
                  </div>
                )}
                {r.status === "open" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Btn danger onClick={() => act("report_valid", r.id, undefined, "Report is valid: TERMINATE the seller and remove their listings?")}>Valid - terminate seller</Btn>
                    <Btn danger onClick={() => act("report_fake", r.id, undefined, "Report is fake: TERMINATE the buyer?")}>Fake - terminate buyer</Btn>
                    <Btn onClick={() => act("report_dismiss", r.id)}>Dismiss</Btn>
                  </div>
                )}
              </div>
            )))}

            {tab === "Users" && users.map((u) => (
              <div key={u.id} className="card flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div><p className="font-semibold text-brand-900">{u.full_name || "(no name)"} <span className="font-normal text-ink-mute">· {u.role}{u.company ? ` · ${u.company}` : ""}</span></p><p className="text-xs text-ink-mute">Warnings: {u.warnings} · joined {dateTime(u.created_at)}</p></div>
                <div className="flex items-center gap-2">{u.banned && <span className="badge-bad">terminated</span>}
                  <Btn onClick={() => act("warn_user", u.id, undefined, "Send a warning?")}>Warn</Btn>
                  {u.banned ? <Btn onClick={() => act("unban_user", u.id)}>Restore</Btn> : <Btn danger onClick={() => act("ban_user", u.id, undefined, "Terminate this user?")}>Terminate</Btn>}
                </div>
              </div>
            ))}

            {tab === "Settings" && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="card p-5">
                  <h3 className="text-lg">Change admin login</h3>
                  <p className="mt-1 text-sm text-ink-soft">Leave a field empty to keep it. ID 4+ characters; password 12+; key 6+. Stored only as hashes.</p>
                  <PasswordInput wrapperClassName="mt-3" placeholder="Current admin password (required)" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="off" />
                  <input type="text" className="input mt-2" placeholder="New admin ID" value={nId} onChange={(e) => setNId(e.target.value)} autoComplete="off" autoCapitalize="none" />
                  <PasswordInput wrapperClassName="mt-2" placeholder="New admin password" value={nPw} onChange={(e) => setNPw(e.target.value)} autoComplete="off" />
                  <PasswordInput wrapperClassName="mt-2" placeholder="New admin key" value={nKey} onChange={(e) => setNKey(e.target.value)} autoComplete="off" />
                  <LoadingButton className="btn-primary mt-3" loading={saving} loadingText="Updating" disabled={!cur || !(nId || nPw || nKey)} onClick={changeCreds}>Update login</LoadingButton>
                </div>
                <div className="card p-5">
                  <h3 className="text-lg">Audit log</h3>
                  <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto text-xs text-ink-soft">
                    {d.audit.map((a, i) => <li key={i}><span className="font-medium text-brand-800">{a.action}</span> {a.target ? `#${String(a.target).slice(0, 8)}` : ""} {a.note ?? ""} · {dateTime(a.created_at)}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
