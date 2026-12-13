"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, month } from "@/lib/api";
import { Band, RiskRank, PageTitle, Table, Td, Pager, Loading, ErrorNote } from "@/components/ui";
import IndiaMap from "@/components/IndiaMap";
import Pick from "@/components/Pick";

export default function Companies() {
  const [sort, setSort] = useState("risk");
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [all, setAll] = useState(false); // full list with filters, or just the top 5

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/api/companies?sort=${sort}&q=${encodeURIComponent(q)}&state=${encodeURIComponent(state)}&period=${period}&page=${page}&size=50`)
        .then(setD).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [sort, q, state, period, page]);

  return (
    <div>
      <PageTitle title="Companies"
        sub="Every manufacturer with at least one failed batch, ranked by how likely it is to have another failed batch in the next 6 months (#1 = riskiest), based on its past record." />

      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-medium">Where the failed batches were made</h2>
          {state && <button className="text-sm text-brand hover:underline" onClick={() => { setState(""); setPage(1); }}>Show all of India</button>}
        </div>
        <IndiaMap picked={state} onPick={(st) => { setState(st === state ? "" : st); setPage(1); }} />
      </section>

      {!all && (
        <section className="card mt-4 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-medium">Riskiest companies{state ? ` in ${state.split(",").length > 1 ? state.split(",").length + " states" : state}` : ""}</h2>
            {d && <span className="text-xs text-muted">{d.total} companies{state ? ` in ${state.split(",").length > 1 ? state.split(",").length + " states" : state}` : ""} have a failed batch</span>}
          </div>
          {!d ? <Loading /> : (
            <ol className="mt-3 divide-y divide-line/70">
              {d.items.slice(0, 5).map((c: any, i: number) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bad-light text-xs font-medium text-bad">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/companies/${c.id}`} className="font-medium text-ink">{c.name}</Link>
                    <div className="text-xs text-muted">{c.state || "State not known"} &middot; {c.total_failures} failed batches &middot; last {month(c.last_month)}</div>
                    <div className="mt-1.5 text-sm sm:hidden"><RiskRank c={c} /></div>
                  </div>
                  <span className="hidden text-sm sm:inline"><RiskRank c={c} /></span>
                </li>
              ))}
            </ol>
          )}
          <button className="btn-light mt-3 w-full" onClick={() => setAll(true)}>
            Show all {d ? d.total : ""} companies{state ? ` in ${state.split(",").length > 1 ? state.split(",").length + " states" : state}` : ""} &darr;
          </button>
        </section>
      )}

      {all && (<>
      <div className="mb-4 mt-6 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Company name" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <Pick multi className="w-full sm:w-64" allLabel="All states" value={state ? state.split(",") : []}
          options={(d?.states || []).map((x: string) => ({ value: x, label: x }))}
          onChange={(v) => { setState(v.join(",")); setPage(1); }} />
        <Pick className="w-full sm:w-48" value={[period]} onChange={(v) => { setPeriod(v[0]); setPage(1); }} options={[
          { value: "all", label: "All time" }, { value: "year", label: "This year" }, { value: "1m", label: "Last month" },
          { value: "3m", label: "Last 3 months" }, { value: "6m", label: "Last 6 months" }, { value: "1y", label: "Last 1 year" },
          { value: "2y", label: "Last 2 years" }, { value: "3y", label: "Last 3 years" }]} />
        <Pick className="w-full sm:w-60" value={[sort]} onChange={(v) => { setSort(v[0]); setPage(1); }} options={[
          { value: "risk", label: "Sort by risk" }, { value: "failures", label: "Sort by failed batches" },
          { value: "repeat", label: "Sort by repeat score" }, { value: "recent", label: "Most recent failure" }, { value: "name", label: "Name A-Z" }]} />
      </div>
      {d?.period && (
        <p className="mb-2 text-sm text-muted">
          {d.period.from
            ? <>Failed batches in CDSCO lists from <b className="text-ink">{month(d.period.from, true)}</b> to <b className="text-ink">{month(d.period.to, true)}</b> &middot; {d.total} companies</>
            : <>All CDSCO lists on record, up to <b className="text-ink">{month(d.period.to, true)}</b> &middot; {d.total} companies</>}
        </p>
      )}
      {err && <ErrorNote msg={err} />}
      {!d ? <Loading /> : (
        <>
        {/* phones: cards, so the risk is always visible */}
        <ul className="space-y-2 md:hidden">
          {d.items.map((c: any) => (
            <li key={c.id} className="card p-4">
              <Link href={`/companies/${c.id}`} className="font-medium text-ink">{c.name}</Link>
              <div className="mt-1 text-xs text-muted">{c.state || "-"} &middot; {c.period_failures} failed &middot; last {month(c.last_month)} &middot; repeat {Math.round(c.repeat_score)}</div>
              <div className="mt-2 text-sm"><RiskRank c={c} /></div>
            </li>
          ))}
          <li><Pager page={page} total={d.total} size={50} onPage={setPage} /></li>
        </ul>
        <div className="card hidden p-2 md:block">
          <Table head={["Company", "State", period === "all" ? "Failed batches" : "Failed in period", "Last failure", "Repeat score", "Risk rank"]}>
            {d.items.map((c: any) => (
              <tr key={c.id}>
                <Td><Link href={`/companies/${c.id}`}>{c.name}</Link></Td>
                <Td className="text-muted">{c.state || "-"}</Td>
                <Td className="tabular-nums">{c.period_failures}{period !== "all" && <span className="text-xs text-muted"> of {c.total_failures}</span>}</Td>
                <Td className="whitespace-nowrap text-muted">{month(c.last_month)}</Td>
                <Td className="tabular-nums">{Math.round(c.repeat_score)}</Td>
                <Td><RiskRank c={c} /></Td>
              </tr>
            ))}
          </Table>
          <div className="px-2 pb-2"><Pager page={page} total={d.total} size={50} onPage={setPage} /></div>
        </div>
        <button className="btn-light mt-3" onClick={() => { setAll(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Show less &uarr;</button>
        </>
      )}
      </>)}
    </div>
  );
}
