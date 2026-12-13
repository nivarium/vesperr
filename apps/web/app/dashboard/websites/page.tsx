"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../../lib/api";

type Domain = { id: string; hostname: string; isPrimary: boolean; verificationStatus: string; verifiedAt: string | null };
type Website = { id: string; businessId: string; name: string; primaryUrl: string; status: string; createdAt: string; role: string; domains: Domain[] };
type Account = { id: string; name: string; role: string; status: string };

const statusLabel: Record<string, string> = {
  approved: "Onaylandı",
  pending_review: "İncelemede",
  rejected: "Reddedildi",
  suspended: "Askıya alındı"
};

export default function WebsitesPage() {
  const router = useRouter();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ websites: Website[] }>("/websites"),
      apiRequest<{ accounts: Account[] }>("/accounts")
    ]).then(([siteResult, accountResult]) => {
      if (!active) return;
      setWebsites(siteResult.websites ?? []);
      setAccounts(accountResult.accounts ?? []);
      setAccountId(accountResult.accounts?.[0]?.id ?? "");
    }).catch((cause) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : "Web siteleri yüklenemedi.");
      router.replace("/login");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const visibleSites = useMemo(() => websites.filter((site) => {
    const matchesAccount = !accountId || site.businessId === accountId;
    const needle = query.trim().toLocaleLowerCase("tr-TR");
    const matchesQuery = !needle || site.name.toLocaleLowerCase("tr-TR").includes(needle)
      || site.primaryUrl.toLocaleLowerCase("tr-TR").includes(needle)
      || site.domains.some((domain) => domain.hostname.toLocaleLowerCase("tr-TR").includes(needle));
    return matchesAccount && matchesQuery;
  }), [websites, accountId, query]);

  if (loading) return <main className="dashboard-loading"><span className="brand">VESPER<span>.</span></span><p>Web siteleriniz yükleniyor…</p></main>;

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/">VESPER<span>.</span></Link>
        <p className="sidebar-caption">ÇALIŞMA ALANI</p>
        <nav className="dashboard-nav" aria-label="Ana menü">
          <Link href="/dashboard">Genel Bakış</Link>
          <Link className="active" href="/dashboard/websites">Web Siteleri</Link>
          <Link href="/dashboard/inbox">Gelen Kutusu</Link>
          <Link href="/dashboard/visitors">Ziyaretçiler ve Müşteriler</Link>
          <Link href="/dashboard/team">Ekip Yönetimi</Link>
          <Link href="/dashboard/settings">Ayarlar</Link>
        </nav>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="workspace-picker">
            <span className="topbar-muted">Çalışma alanı</span>
            {accounts.length > 1 ? <select aria-label="İşletme hesabı seçin" value={accountId} onChange={(event) => setAccountId(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select> : <strong>{accounts[0]?.name ?? "İşletme hesabı"}</strong>}
          </div>
          <span className="account-role">{accounts.find((account) => account.id === accountId)?.role ?? "Üye"}</span>
        </header>
        <div className="dashboard-content">
          <p className="eyebrow">WEB SİTESİ YÖNETİMİ</p>
          <h1>Web siteleriniz.</h1>
          <p className="dashboard-intro">Onaylanan sitelerinizi, alan adı doğrulamalarını ve widget kurulumlarını tek yerden yönetin.</p>
          <div className="website-toolbar">
            <label className="website-search"><span className="sr-only">Web sitesi ara</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="İsim, adres veya domain ile ara…" /></label>
            <span className="website-count">{visibleSites.length} / {websites.filter((site) => !accountId || site.businessId === accountId).length} web sitesi</span>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {visibleSites.length === 0 ? (
            <div className="dashboard-empty"><strong>{query ? "Aramanızla eşleşen site bulunamadı." : "Henüz web siteniz bulunmuyor."}</strong><p>{query ? "Farklı bir isim veya domain deneyin." : "Başvurunuz onaylandığında ve siteniz hesabınıza eklendiğinde burada görünecek."}</p></div>
          ) : (
            <div className="website-list website-list-page">
              {visibleSites.map((site) => {
                const verified = site.domains.filter((domain) => domain.verificationStatus === "verified").length;
                return (
                  <article className="website-row" key={site.id}>
                    <div className="website-monogram" aria-hidden="true">{site.name.slice(0, 1).toUpperCase()}</div>
                    <div className="website-details">
                      <Link href={`/dashboard/websites/${site.id}`}><strong>{site.name}</strong></Link>
                      <a href={site.primaryUrl} target="_blank" rel="noreferrer">{site.primaryUrl}</a>
                      <small>{site.domains.length} domain · {verified} doğrulanmış</small>
                    </div>
                    <span className={`website-status ${site.status === "approved" ? "is-approved" : ""}`}>{statusLabel[site.status] ?? site.status}</span>
                    <Link className="website-open-link" href={`/dashboard/websites/${site.id}`}>Yönet →</Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
