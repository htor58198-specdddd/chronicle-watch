"use client";
import { useEffect, useMemo, useState } from "react";
import { catalog, type CatalogItem } from "../lib/catalog";
import { posterUrlFor } from "../lib/media-meta";
import { tierNames, tierColors, tierLabels, type Tier, type Rankings } from "../lib/tiers";

type TierPerson = { userId: string; displayName: string; username: string; following: boolean };
const eligible = catalog.filter(item => item.availableUnits > 0 && ["film", "season", "special"].includes(item.type));

function RankCard({ item, tier, enabled, onRank, busy }: { item: CatalogItem; tier?: Tier; enabled: boolean; busy: boolean; onRank: (id:string,tier:Tier|null)=>void }) {
  const poster = posterUrlFor(item.id);
  return <article className="rank-card" draggable={enabled && !busy} onDragStart={e => { e.dataTransfer.setData("text/plain",item.id); e.dataTransfer.effectAllowed="move"; }}>
    <div className="rank-poster"><span>{item.code}</span>{poster && <img src={poster} alt="" loading="lazy" onError={e => { e.currentTarget.hidden=true; }} />}</div>
    <div className="rank-card-title" title={item.title}>{item.title}</div>
    {enabled && <select value={tier ?? ""} disabled={busy} aria-label={`${item.title} kategorisi`} onChange={e => onRank(item.id,e.target.value ? e.target.value as Tier : null)}><option value="">Sıralanmamış</option>{tierNames.map(t => <option key={t} value={t}>{t} · {tierLabels[t]}</option>)}</select>}
  </article>;
}

function wrapText(ctx:CanvasRenderingContext2D, value:string, width:number) {
  const lines:string[]=[]; let line="";
  for (const word of value.split(" ")) {
    if (line && ctx.measureText(line+" "+word).width > width) { lines.push(line); line=word; }
    else line+=(line?" ":"")+word;
  }
  if(line) lines.push(line);
  return lines.slice(0,3);
}

function exportRankings(rankings:Rankings, name:string) {
  const rows = tierNames.map(tier => ({tier, items:eligible.filter(item => rankings[item.id]===tier)}));
  const width=1200, cols=5, tileW=196, tileH=92, gap=10;
  const heights=rows.map(r=>Math.max(1,Math.ceil(r.items.length/cols))*(tileH+gap)+22);
  const canvas=document.createElement("canvas"); canvas.width=width;canvas.height=155+heights.reduce((a,b)=>a+b,0)+44;
  const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("Görsel oluşturulamadı.");
  const bg=ctx.createLinearGradient(0,0,width,canvas.height);bg.addColorStop(0,"#231c36");bg.addColorStop(1,"#09090e");ctx.fillStyle=bg;ctx.fillRect(0,0,width,canvas.height);
  ctx.fillStyle="#bfabea"; ctx.font="bold 21px Arial";ctx.fillText("CHRONICLE  /  SECRET WARS ERA",36,44);
  ctx.fillStyle="#f7f4ff";ctx.font="bold 49px Arial";ctx.fillText("MY MARVEL TIER LIST",36,105);
  ctx.fillStyle="#c9bddb";ctx.font="20px Arial";ctx.fillText("@"+name,36,136);
  let y=155;
  rows.forEach((row,i)=>{
    ctx.fillStyle="#181523";ctx.fillRect(30,y,width-60,heights[i]-5);ctx.fillStyle=tierColors[row.tier];ctx.fillRect(30,y,85,heights[i]-5);
    ctx.fillStyle="#101017";ctx.font="bold 50px Arial";ctx.fillText(row.tier,54,y+62);
    row.items.forEach((item,j)=>{
      const x=126+(j%cols)*(tileW+gap), ty=y+10+Math.floor(j/cols)*(tileH+gap);
      ctx.fillStyle="#2b263a";ctx.fillRect(x,ty,tileW,tileH);
      ctx.fillStyle="#eeeaf8";ctx.font="bold 17px Arial";
      wrapText(ctx,item.title,tileW-18).forEach((line,k)=>ctx.fillText(line,x+9,ty+23+k*20));
      ctx.font="13px Arial";ctx.fillStyle="#b5aac9";ctx.fillText(String(item.releaseYear),x+9,ty+81);
    });
    y+=heights[i];
  });
  const link=document.createElement("a");link.download="chronicle-marvel-tier-list.png";link.href=canvas.toDataURL("image/png");link.click();
}

export default function MarvelTierList({ progress, people, username, apiFetch, onToast }: {
  progress: Record<string,number>; people: TierPerson[]; username:string;
  apiFetch: <T>(path:string,init?:RequestInit)=>Promise<T>; onToast:(message:string)=>void;
}) {
  const [target,setTarget]=useState("");
  const [rankings,setRankings]=useState<Rankings>({});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState("");
  const [watchedOnly,setWatchedOnly]=useState(false);
  const [dragTier,setDragTier]=useState<Tier|"unranked"|null>(null);
  useEffect(()=>{
    let active=true;setLoading(true);setError("");setRankings({});
    apiFetch<{rankings:Rankings}>(`/api/tiers${target ? "?userId="+encodeURIComponent(target) : ""}`)
      .then(data=>{if(active)setRankings(data.rankings)})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:"Tier list yüklenemedi.")})
      .finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[apiFetch,target]);
  const pool=useMemo(()=>eligible.filter(item=>!rankings[item.id] && (!watchedOnly || (progress[item.id]??0)>=item.availableUnits) && item.title.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR").trim())),[progress,query,rankings,watchedOnly]);
  const count=eligible.filter(item=>rankings[item.id]).length;
  const readOnly=!!target;
  async function rank(id:string,tier:Tier|null){
    if(readOnly||busy||loading||error||!eligible.some(item=>item.id===id))return;
    const before=rankings; const next={...rankings};if(tier)next[id]=tier;else delete next[id];
    setRankings(next);setBusy(true);
    try{await apiFetch("/api/tiers",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({contentId:id,tier})})}
    catch(e){setRankings(before);onToast(e instanceof Error?e.message:"Sıralama kaydedilemedi.")}
    finally{setBusy(false)}
  }
  function drop(event:React.DragEvent, tier:Tier|null){event.preventDefault();setDragTier(null);const id=event.dataTransfer.getData("text/plain");if(id)void rank(id,tier)}
  return <section className="tier-page">
    <header className="tier-heading"><div><p className="eyebrow">Kişisel arşiv</p><h1>MY MARVEL<br/>TIER LIST</h1><p>Filmler, diziler ve özel yapımlar. Kendi Marvel sıralaman.</p></div><div className="tier-head-actions"><label>Tier list sahibi<select disabled={busy} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Benim tier list'im</option>{people.filter(p=>p.following).map(p=><option key={p.userId} value={p.userId}>{p.displayName} · @{p.username}</option>)}</select></label>{!readOnly&&!loading&&!error&&<button className="button primary" disabled={!count||busy} onClick={()=>{try {exportRankings(rankings,username)}catch(e){onToast(e instanceof Error?e.message:"Görsel oluşturulamadı.")}}}>PNG olarak indir</button>}</div></header>
    {loading?<div className="empty-panel">Tier list yükleniyor…</div>:error?<div className="empty-panel" role="alert">{error}</div>:<>
      <div className="tier-meta"><span>{count} yapım sıralandı</span><span>{readOnly?"Arkadaşının sıralaması":busy?"Kaydediliyor…":"Değişiklikler otomatik kaydedilir"}</span></div>
      <div className="tier-board">
        {tierNames.map(tier=>{const items=eligible.filter(i=>rankings[i.id]===tier);return <section key={tier} className={`tier-row ${dragTier===tier?"drop-active":""}`} onDragOver={e=>{if(!readOnly&&!busy){e.preventDefault();setDragTier(tier)}}} onDragLeave={()=>setDragTier(null)} onDrop={e=>drop(e,tier)}>
          <div className="tier-label" style={{background:tierColors[tier]}}><strong>{tier}</strong><small>{tierLabels[tier]}</small></div>
          <div className="tier-cards">{items.length?items.map(item=><RankCard key={item.id} item={item} tier={tier} enabled={!readOnly} busy={busy} onRank={rank}/>):<span className="tier-empty">{readOnly?"Henüz yapım yok":"Yapımlarını buraya sürükle"}</span>}</div>
        </section>})}
      </div>
      {!readOnly && <section className={`tier-pool ${dragTier==="unranked"?"drop-active":""}`} onDragOver={e=>{if(!busy){e.preventDefault();setDragTier("unranked")}}} onDragLeave={()=>setDragTier(null)} onDrop={e=>drop(e,null)}>
        <div className="road-heading"><div><h2>Sıralanmamış yapımlar</h2><p>{pool.length} yapım · Sürükle veya kategorisini seç.</p></div><label className="road-filter"><input type="checkbox" checked={watchedOnly} onChange={e=>setWatchedOnly(e.target.checked)}/> Sadece izlediklerim</label></div>
        <input type="search" aria-label="Tier list için yapım ara" placeholder="Film veya dizi ara…" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="rank-pool-grid">{pool.map(item=><RankCard key={item.id} item={item} enabled busy={busy} onRank={rank}/>)}</div>{!pool.length&&<p className="muted">Bu filtreye uygun yapım yok.</p>}
      </section>}
    </>}
    <p className="media-note">Tier list yalnızca karşılıklı takip ettiğin arkadaşların tarafından görülebilir.</p>
  </section>;
}
