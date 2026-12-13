"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../lib/api";

type SessionUser = { id: string; email: string; displayName: string | null };
type Website = { businessId: string; id: string; name: string; primaryUrl: string; status: string; domains: { hostname: string; verificationStatus: string }[] };
type Account = { id: string; name: string; role: string; status: string };

const statusLabels: Record<string, string> = {
  approved: "Onaylandı",
  pending_review: "İncelemede",
  rejected: "Reddedildi",
  suspended: "Askıya alındı"
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await apiRequest<{ user: SessionUser }>("/auth/session");
        const [accountResult, websiteResult] = await Promise.all([
          apiRequest<{ accounts: Account[] }>("/accounts"),
          apiRequest<{ websites: Website[] }>("/websites")
        ]);
        if (!active) return;
        setUser(session.user);
        setAccounts(accountResult.accounts ?? []);
        setSelectedAccountId(accountResult.accounts?.[0]?.id ?? "");
        setWebsites(websiteResult.websites ?? []);
      } catch {
        if (active) router.replace("/login");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  const selectedAccount = accounts.find((account) => account.id === selectedAccountId) ?? accounts[0];
  const visibleWebsites = websites.filter((site) => site.businessId === selectedAccountId);

  async function logout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  if (loading) {
    return <main className="dashboard-loading"><span className="brand">VESPER<span>.</span></span><p>Çalışma alanınız yükleniyor…</p></main>;
  }

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/">VESPER<span>.</span></Link>
        <p className="sidebar-caption">ÇALIŞMA ALANI</p>
        <nav className="dashboard-nav" aria-label="Ana menü">
          <a className="active" href="#overview">Genel Bakış</a>
          <Link href="/dashboard/inbox">Gelen Kutusu</Link>
          <Link href="/dashboard/visitors">Ziyaretçiler ve Müşteriler</Link>
          <Link href="/dashboard/websites">Web Sitelerim</Link>
          <Link href="/dashboard/ai">Yapay Zekâ</Link>
          <Link href="/dashboard/automations">Otomasyonlar</Link>
          <Link href="/dashboard/reports">Raporlar</Link>
          <Link href="/dashboard/team">Ekip Yönetimi</Link>
          <Link href="/dashboard/billing">Plan ve Faturalandırma</Link>
          <Link href="/dashboard/settings">Ayarlar</Link>
          <Link href="/dashboard/support">Destek</Link>
          <Link href="/dashboard/developer">Geliştirici</Link>
        </nav>
        <div className="sidebar-bottom">
          <span>{user?.displayName || user?.email || "Hesap"}</span>
          <button onClick={logout}>Oturumu kapat</button>
        </div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="workspace-picker"><span className="topbar-muted">Çalışma alanı</span>{accounts.length > 1 ? <select aria-label="İşletme hesabı seçin" value={selectedAccountId} onChange={(event) => setSelectedAccountId(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select> : <strong>{selectedAccount?.name ?? "İşletme hesabı"}</strong>}</div>
          <span className="account-role">{selectedAccount?.role ?? "Üye"}</span>
        </header>
        <div className="dashboard-content" id="overview">
          <p className="eyebrow">GENEL BAKIŞ</p>
          <h1>Merhaba{user?.displayName ? `, ${user.displayName}` : ""}.</h1>
          <p className="dashboard-intro">Web sitelerinizi ve VESPER çalışma alanınızı buradan yönetin.</p>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="metric-grid">
            <article><span>Kayıtlı web sitesi</span><strong>{visibleWebsites.length}</strong><small>Seçili hesaba bağlı siteler</small></article>
            <article><span>İşletme hesabı</span><strong>{accounts.length}</strong><small> erişiminiz olan hesap</small></article>
            <article><span>Onaylı web sitesi</span><strong>{visibleWebsites.filter((site) => site.status === "approved").length}</strong><small>Yönetici incelemesinden geçen</small></article>
          </div>
          <section className="dashboard-section" id="websites">
            <div className="dashboard-section-heading"><div><p className="eyebrow">WEB SİTESİ YÖNETİMİ</p><h2>Web siteleriniz</h2></div><span>{visibleWebsites.length} kayıt</span></div>
            {visibleWebsites.length === 0 ? (
              <div className="dashboard-empty"><strong>Henüz web sitesi bulunmuyor.</strong><p>Başvurunuz onaylandığında web siteleriniz burada listelenir.</p></div>
            ) : (
              <div className="website-list">
                {visibleWebsites.map((site) => (
                  <article className="website-row" key={site.id}>
                    <div className="website-monogram" aria-hidden="true">{site.name.slice(0, 1).toUpperCase()}</div>
                    <div className="website-details"><Link href={`/dashboard/websites/${site.id}`}><strong>{site.name}</strong></Link><a href={site.primaryUrl} target="_blank" rel="noreferrer">{site.primaryUrl}</a><small>{site.domains.map((domain) => domain.hostname).join(" · ")}</small></div>
                    <span className={`website-status ${site.status === "approved" ? "is-approved" : ""}`}>{statusLabels[site.status] ?? site.status}</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
