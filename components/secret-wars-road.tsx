"use client";
import { useMemo, useState } from "react";
import { type CatalogItem } from "../lib/catalog";
import { posterUrlFor } from "../lib/media-meta";
import { secretWarsItems } from "../lib/secret-wars";

export default function SecretWarsRoad({ progress, onProgress, onChronology }: {
  progress: Record<string, number>;
  onProgress: (item: CatalogItem, finish?: boolean) => Promise<void>;
  onChronology: () => void;
}) {
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [busy, setBusy] = useState("");
  const completed = (item: CatalogItem) => item.availableUnits > 0 && (progress[item.id] ?? 0) >= item.availableUnits;
  const released = secretWarsItems.filter(({ item }) => item.availableUnits > 0);
  const done = released.filter(({ item }) => completed(item)).length;
  const next = released.find(({ item }) => !completed(item));
  const pct = Math.round(done / released.length * 100);
  const entries = useMemo(() => secretWarsItems.map((entry, index) => ({ ...entry, index })).filter(({ item }) => !onlyRemaining || !completed(item)), [onlyRemaining, progress]);
  async function update(item: CatalogItem, finish = false) {
    if (busy || !item.availableUnits) return;
    setBusy(item.id);
    try { await onProgress(item, finish); } finally { setBusy(""); }
  }

  return <section className="road-page">
    <header className="era-hero">
      <div className="era-backdrop" aria-hidden="true" />
      <div className="era-content">
        <p className="eyebrow">Chronicle · Secret Wars dönemi</p>
        <h1>ROAD TO<br/><strong>SECRET WARS</strong></h1>
        <p>Evrenler birleşmeden önce hikâyeyi yakala. Tek bir spoiler içermeyen hazırlık rotası.</p>
        <div className="era-actions">
          {next && <button className="button primary" onClick={() => document.getElementById("road-next")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Yolculuğa devam et</button>}
          <button className="button secondary" onClick={onChronology}>Tüm kronolojiler</button>
        </div>
      </div>
      <div className="era-progress">
        <span>HAZIRLIK DURUMU</span>
        <strong>%{pct}</strong>
        <div className="road-meter" role="progressbar" aria-label="Secret Wars hazırlığı" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></div>
        <p>{done} / {released.length} yayımlanmış yapım tamamlandı</p>
        {next && <small>Sıradaki: {next.item.title}</small>}
      </div>
    </header>
    <div className="road-heading"><div><h2>İzleme sıralaması</h2><p>Chronicle önerisi · Resmî Marvel kronolojisi değildir.</p></div><label className="road-filter"><input type="checkbox" checked={onlyRemaining} onChange={e => setOnlyRemaining(e.target.checked)} /> Kalanları göster</label></div>
    <div className="road-list">
      {entries.map(({ item, reason, index }) => {
        const current = Math.min(progress[item.id] ?? 0, item.availableUnits);
        const done = completed(item);
        const locked = !item.availableUnits;
        const isNext = next?.item.id === item.id;
        const poster = posterUrlFor(item.id);
        return <article id={isNext ? "road-next" : undefined} className={`road-stop ${done ? "road-done" : ""} ${isNext ? "road-next" : ""} ${locked ? "road-locked" : ""}`} key={item.id}>
          <span className="road-position" aria-label={`Sıra ${index+1}`}>{done ? "✓" : String(index+1).padStart(2,"0")}</span>
          <div className="road-poster"><span>{item.code}</span>{poster && <img src={poster} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />}</div>
          <div className="road-copy">
            <small>{item.releaseYear} · {item.type === "season" ? "Dizi" : "Film"} {isNext && "· SIRADAKİ"}</small>
            <h3>{item.title}</h3><p>{reason}</p>
            {item.type === "season" && <div className="road-season"><div className="road-meter"><span style={{width:`${current / item.availableUnits * 100}%`}} /></div><span>{current}/{item.availableUnits} bölüm</span></div>}
          </div>
          <div className="road-actions">
            {locked ? <span className="road-status">Henüz yayımlanmadı</span> : done ? <><span className="road-status done">Tamamlandı</span><button className="button ghost" disabled={!!busy} onClick={() => update(item)}>Geri al</button></> : <><button className="button primary" disabled={!!busy} onClick={() => update(item)}>{item.type === "season" ? "+1 bölüm" : "İzlendi"}</button>{item.type === "season" && <button className="button ghost" disabled={!!busy} onClick={() => update(item,true)}>Sezonu bitir</button>}</>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
