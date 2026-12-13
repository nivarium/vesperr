"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../../lib/api";

type Conversation = {
  id: string; websiteId: string; websiteName: string; visitorId: string;
  visitorName: string | null; visitorEmail: string | null; status: string;
  subject: string | null; lastMessageAt: string; createdAt: string;
};

const labels: Record<string, string> = { open: "Açık", resolved: "Çözüldü", archived: "Arşivlendi" };

export default function InboxPage() {
  const router = useRouter();
  const [items, setItems] = useState<Conversation[]>([]);
  const [status, setStatus] = useState("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ conversations: Conversation[] }>(`/conversations?status=${status}`)
      .then((result) => { if (active) setItems(result.conversations ?? []); })
      .catch(() => { if (active) router.replace("/login"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status, router]);

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar"><Link className="brand" href="/">VESPER<span>.</span></Link><p className="sidebar-caption">ÇALIŞMA ALANI</p><nav className="dashboard-nav"><Link href="/dashboard">Genel Bakış</Link><a className="active" href="#inbox">Gelen Kutusu</a></nav></aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><div><Link className="topbar-muted" href="/dashboard">← Genel bakış</Link><strong>Gelen Kutusu</strong></div></header>
        <div className="dashboard-content" id="inbox">
          <p className="eyebrow">MÜŞTERİ İLETİŞİMİ</p><h1>Gelen kutusu.</h1>
          <p className="dashboard-intro">Web sitelerinizden gelen ziyaretçi konuşmalarını tek yerde yönetin.</p>
          <div className="inbox-tabs">{["open","resolved","archived"].map((value) => <button key={value} className={status === value ? "active" : ""} onClick={() => setStatus(value)}>{labels[value]}</button>)}</div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {loading ? <p className="inbox-empty">Konuşmalar yükleniyor…</p> : items.length === 0 ? <div className="dashboard-empty inbox-empty"><strong>Bu görünümde henüz konuşma yok.</strong><p>Widget üzerinden yeni ziyaretçi konuşmaları geldiğinde burada listelenecek.</p></div> : (
            <div className="inbox-list">{items.map((item) => <Link className="inbox-row" href={`/dashboard/inbox/${item.id}`} key={item.id}><span className="inbox-avatar">{(item.visitorName || item.visitorEmail || "Z").slice(0,1).toUpperCase()}</span><span className="inbox-row-main"><strong>{item.visitorName || item.visitorEmail || "Anonim ziyaretçi"}</strong><small>{item.websiteName} · {item.subject || "Yeni konuşma"}</small></span><time>{new Date(item.lastMessageAt).toLocaleString("tr-TR")}</time></Link>)}</div>
          )}
        </div>
      </section>
    </main>
  );
}
