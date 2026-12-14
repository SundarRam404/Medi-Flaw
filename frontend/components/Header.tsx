"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, getUser, getToken, saveLogin, logout } from "@/lib/api";
import Logo from "@/components/Logo";
import Avatar, { AVATARS } from "@/components/Avatar";
import PasswordField, { passwordOk } from "@/components/PasswordField";

export default function Header() {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [menu, setMenu] = useState(false);
  const [pick, setPick] = useState(false);
  const [pw, setPw] = useState(false);
  const [nm, setNm] = useState<string | null>(null); // editing name
  const [del, setDel] = useState<string | null>(null); // delete account: typed email
  const [f, setF] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [setp, setSetp] = useState<0 | 1 | 2>(0); // google user: 1 = asking, 2 = code sent
  const [sc, setSc] = useState({ code: "", pw: "" });
  const box = useRef<HTMLDivElement>(null);
  const home = path === "/";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [path]);

  useEffect(() => {
    const load = () => setUser(getUser());
    load();
    window.addEventListener("pa-auth", load);
    return () => window.removeEventListener("pa-auth", load);
  }, []);
  useEffect(() => { setMenu(false); }, [path]);
  useEffect(() => {
    if (!menu) { setPick(false); setPw(false); setMsg(null); setSetp(0); setNm(null); setDel(null); return; }
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [menu]);

  async function chooseAvatar(id: string) {
    try {
      await api("/api/me/settings", { method: "PATCH", body: JSON.stringify({ avatar: id }) });
      const t = getToken();
      if (t) saveLogin(t, { ...user, avatar: id });
      setPick(false);
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      await api("/api/me/delete", { method: "POST", body: JSON.stringify({ confirm_email: del }) });
      setMenu(false); logout(false); router.push("/welcome");
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }

  async function switchType() {
    const to = user.account_type === "personal" ? "business" : "personal";
    if (!confirm(to === "personal" ? "Switch to a Family / personal account? Staff alert emails will be removed." : "Switch to a Pharmacy & Business account?")) return;
    setBusy(true); setMsg(null);
    try {
      const d = await api("/api/me/settings", { method: "PATCH", body: JSON.stringify({ account_type: to }) });
      if (d.account_type !== to) throw new Error("The server is still updating. Please try again in a few minutes.");
      const t = getToken();
      if (t) saveLogin(t, { ...user, account_type: to });
      setMenu(false); router.push("/watchlist");
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const want = (nm || "").trim().replace(/\s+/g, " ");
      const d = await api("/api/me/settings", { method: "PATCH", body: JSON.stringify({ name: want }) });
      if (d.name !== want) throw new Error("The server is still updating. Please try again in a few minutes.");
      const t = getToken();
      if (t) saveLogin(t, { ...user, name: d.name });
      setNm(null); setMsg({ ok: true, t: "Name updated." });
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      await api("/api/auth/password", { method: "POST", body: JSON.stringify({ current: f.current, new: f.next }) });
      setMsg({ ok: true, t: "Password changed." }); setF({ current: "", next: "" }); setPw(false);
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }

  async function sendSetCode() {
    setBusy(true); setMsg(null);
    try { await api("/api/auth/reset/start", { method: "POST", body: JSON.stringify({ email: user.email }) }); setSetp(2); setSc({ code: "", pw: "" }); }
    catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }
  async function finishSet(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const r = await api("/api/auth/reset/finish", { method: "POST", body: JSON.stringify({ email: user.email, code: sc.code, new: sc.pw }) });
      saveLogin(r.token, r.user);
      setSetp(0); setMsg({ ok: true, t: "Password set. You can now log in with Google or with email." });
    } catch (e: any) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  }

  const searchOn = path === "/" || path.startsWith("/batch") || path.startsWith("/search");
  const mine = !user ? "My medicines" : user.account_type === "personal" ? "My family’s medicines" : "My stock";
  const kind = user?.account_type === "personal" ? "Personal account" : "Pharmacy & Business account";

  return (
    <header className={home
      ? `fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${scrolled ? "border-b border-line bg-paper/90 backdrop-blur-md" : ""}`
      : "sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md"}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        <Link href="/" className="flex shrink-0 items-center hover:no-underline" aria-label="Medi-Flaw home">
          <Logo size={24} />
        </Link>
        <span className="mr-auto sm:hidden" />
        <Link href="/about" className={`mr-auto ml-2 hidden shrink-0 items-center gap-1.5 sm:inline-flex rounded-full border px-2 py-1 text-[11px] transition hover:no-underline sm:px-3 sm:text-xs ${
          path.startsWith("/about") ? "border-ink bg-white/80 text-ink" : "border-line/80 bg-white/50 text-muted hover:border-[#d9c7ba] hover:text-ink"}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-brand" /><span className="sm:hidden">What is it?</span><span className="hidden sm:inline">What is Medi-Flaw?</span>
        </Link>
        <Link href="/" className={`hidden shrink-0 rounded-full px-3.5 py-1.5 text-sm text-ink transition hover:no-underline sm:inline-block ${
          searchOn ? "bg-white/80 font-medium shadow-sm" : "opacity-75 hover:bg-white/50 hover:opacity-100"}`}>Search</Link>
        <Link href="/companies" className={`hidden shrink-0 rounded-full px-3.5 py-1.5 text-sm text-ink transition hover:no-underline sm:inline-block ${
          path.startsWith("/companies") ? "bg-white/80 font-medium shadow-sm" : "opacity-75 hover:bg-white/50 hover:opacity-100"}`}>Companies</Link>
        <Link href="/watchlist" className="btn shrink-0 px-3 py-1.5 text-xs hover:no-underline sm:px-4 sm:py-2 sm:text-sm"><span className="sm:hidden">{user?.account_type === "personal" ? "My medicines" : mine}</span><span className="hidden sm:inline">{mine}</span></Link>

        {!user ? (
          <Link href="/welcome" className="shrink-0 rounded-full px-3.5 py-1.5 text-sm text-ink opacity-80 hover:bg-white/50 hover:no-underline hover:opacity-100">Log in</Link>
        ) : (
          <div ref={box} className="relative ml-1">
            <button aria-label="Your profile" aria-expanded={menu} onClick={() => setMenu(!menu)}
              className="rounded-full transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f6dccf]">
              <Avatar user={user} size={36} />
            </button>
            {menu && (
              <div className="absolute right-0 top-12 z-50 w-[300px] rounded-2xl border border-line bg-white p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <button onClick={() => setPick(!pick)} className="group relative" title="Change avatar">
                    <Avatar user={user} size={52} />
                    <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border border-line bg-white text-[10px] text-muted group-hover:text-ink">&#9998;</span>
                  </button>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{user.name}</div>
                    <div className="truncate text-sm text-muted">{user.email}</div>
                    <div className="mt-0.5 text-[11px] text-brand">{kind}</div>
                  </div>
                </div>

                {pick && (
                  <div className="mt-3 rounded-xl bg-paper p-2.5">
                    <div className="label mb-2">Choose your avatar</div>
                    <div className="grid grid-cols-5 gap-2">
                      {AVATARS.map((a) => (
                        <button key={a.id} onClick={() => chooseAvatar(a.id)} aria-label={`Avatar ${a.id}`}
                          className={`grid aspect-square place-items-center rounded-full text-xl transition hover:scale-110 ${user.avatar === a.id ? "ring-2 ring-ink ring-offset-2" : ""}`}
                          style={{ background: a.bg }}>{a.e}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 space-y-0.5 border-t border-line pt-2 text-sm">
                  <Link href="/watchlist" className="block rounded-lg px-2 py-1.5 text-ink hover:bg-paper hover:no-underline">{mine}</Link>
                  {user.role === "admin" && <Link href="/admin" className="block rounded-lg px-2 py-1.5 text-ink hover:bg-paper hover:no-underline">Admin panel</Link>}
                  {user.auth_provider === "google" ? (
                    <>
                      <button onClick={() => (setp ? setSetp(0) : sendSetCode())} disabled={busy} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-paper">
                        Set a password <span className="text-xs text-muted">(to also log in with email)</span>
                      </button>
                      {setp === 2 && (
                        <form onSubmit={finishSet} className="space-y-2 px-2 pb-2 pt-1">
                          <p className="text-xs text-muted">We emailed a 6-digit code to {user.email}.</p>
                          <input className="input py-2 text-center font-mono tracking-[0.4em]" inputMode="numeric" maxLength={6} placeholder="------"
                            value={sc.code} onChange={(e) => setSc({ ...sc, code: e.target.value.replace(/\D/g, "").slice(0, 6) })} />
                          <PasswordField className="py-2 text-sm" placeholder="New password" autoComplete="new-password" checks
                            value={sc.pw} onChange={(v) => setSc({ ...sc, pw: v })} />
                          <button className="btn w-full py-2" disabled={busy || sc.code.length !== 6 || !passwordOk(sc.pw)}>{busy ? "Saving..." : "Set password"}</button>
                        </form>
                      )}
                    </>
                  ) : (
                    <button onClick={() => { setPw(!pw); setMsg(null); }} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-paper">Change password</button>
                  )}
                  {pw && (
                    <form onSubmit={changePw} className="space-y-2 px-2 pb-2 pt-1">
                      <PasswordField className="py-2 text-sm" placeholder="Current password" autoComplete="current-password"
                        value={f.current} onChange={(v) => setF({ ...f, current: v })} />
                      <PasswordField className="py-2 text-sm" placeholder="New password" autoComplete="new-password" checks
                        value={f.next} onChange={(v) => setF({ ...f, next: v })} />
                      <button className="btn w-full py-2" disabled={busy || !passwordOk(f.next)}>{busy ? "Saving..." : "Save new password"}</button>
                    </form>
                  )}
                  <button onClick={switchType} disabled={busy} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-paper">
                    {user.account_type === "personal" ? "Switch to Pharmacy account" : "Switch to Family / personal account"}</button>
                  <button onClick={() => { setNm(nm === null ? (user.name || "") : null); setMsg(null); }} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-paper">Change name</button>
                  {nm !== null && (
                    <form onSubmit={saveName} className="flex gap-2 px-2 pb-2 pt-1">
                      <input className="input py-2 text-sm" placeholder="Your name or shop name" maxLength={60} value={nm} onChange={(e) => setNm(e.target.value)} autoFocus />
                      <button className="btn shrink-0 px-4 py-2" disabled={busy || nm.trim().length < 2}>{busy ? "..." : "Save"}</button>
                    </form>
                  )}
                  {msg && <p className={`mx-2 rounded-lg px-2.5 py-1.5 text-xs ${msg.ok ? "bg-ok-light text-ok" : "bg-bad-light text-bad"}`}>{msg.t}</p>}
                  <button onClick={() => { setMenu(false); logout(); router.push("/welcome"); }}
                    className="block w-full rounded-lg px-2 py-1.5 text-left text-bad hover:bg-bad-light">Log out</button>
                  {user.role !== "admin" && (
                    <button onClick={() => { setDel(del === null ? "" : null); setMsg(null); }}
                      className="mt-1 block w-full rounded-lg px-2 py-1.5 text-left text-xs text-muted hover:bg-bad-light hover:text-bad">Delete my account</button>
                  )}
                  {del !== null && (
                    <form onSubmit={deleteAccount} className="space-y-2 rounded-xl bg-bad-light p-2.5">
                      <p className="text-xs text-bad">This deletes your account and every saved medicine. It cannot be undone. Type <b>{user.email}</b> to confirm.</p>
                      <input className="input py-2 text-sm" placeholder={user.email} value={del} onChange={(e) => setDel(e.target.value)} autoFocus />
                      <button className="w-full rounded-full bg-bad py-2 text-sm font-medium text-white disabled:opacity-40"
                        disabled={busy || del.trim().toLowerCase() !== (user.email || "").toLowerCase()}>{busy ? "Deleting..." : "Delete forever"}</button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </nav>
      {/* phones: main pages always one tap away */}
      <div className="mx-auto flex max-w-6xl gap-1.5 px-4 pb-2.5 sm:hidden">
        {[["/", "Search", searchOn], ["/companies", "Companies", path.startsWith("/companies")], ["/about", "What is it?", path.startsWith("/about")]].map(([href, label, on]) => (
          <Link key={href as string} href={href as string}
            className={`flex-1 rounded-full border py-1.5 text-center text-[13px] transition hover:no-underline ${
              on ? "border-ink bg-ink font-medium text-white" : "border-line bg-white/70 text-ink"}`}>{label as string}</Link>
        ))}
      </div>
    </header>
  );
}
