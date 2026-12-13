"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiRequest } from "../../../../lib/api";

type Domain = { id: string; hostname: string; isPrimary: boolean; verificationStatus: string; verifiedAt: string | null };
type Website = { id: string; name: string; primaryUrl: string; status: string; domains: Domain[] };
type VerificationInstructions = { domainId: string; hostname: string; recordType: string; recordName: string; recordValue: string };

export default function WebsiteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [website, setWebsite] = useState<Website | null>(null);
  const [instructions, setInstructions] = useState<VerificationInstructions | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyDomain, setBusyDomain] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadWebsite = useCallback(async () => {
    const result = await apiRequest<{ website: Website }>(`/websites/${params.id}`);
    setWebsite(result.website);
  }, [params.id]);

  useEffect(() => {
    let active = true;
    apiRequest<{ website: Website }>(`/websites/${params.id}`)
      .then((result) => { if (active) setWebsite(result.website); })
      .catch(() => { if (active) router.replace("/dashboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, router]);

  async function createVerification(domainId: string) {
    setBusyDomain(domainId);
    setError("");
    setMessage("");
    try {
      const result = await apiRequest<{ verification: VerificationInstructions }>(
        `/websites/${params.id}/domains/${domainId}/verification`,
        { method: "POST" }
      );
      setInstructions(result.verification);
      await loadWebsite();
      setMessage("DNS doğrulama kaydı oluşturuldu. Aşağıdaki TXT kaydını alan adınızın DNS yönetimine ekleyin.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Doğrulama kaydı oluşturulamadı.");
    } finally {
      setBusyDomain("");
    }
  }

  async function checkVerification(domainId: string) {
    setBusyDomain(domainId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/websites/${params.id}/domains/${domainId}/verification/check`, { method: "POST" });
      setInstructions(null);
      await loadWebsite();
      setMessage("Alan adı başarıyla doğrulandı.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "DNS doğrulaması tamamlanamadı.");
    } finally {
      setBusyDomain("");
    }
  }

  if (loading) return <main className="dashboard-loading"><span className="brand">VESPER<span>.</span></span><p>Web sitesi yükleniyor…</p></main>;
  if (!website) return null;

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/">VESPER<span>.</span></Link>
        <p className="sidebar-caption">ÇALIŞMA ALANI</p>
        <nav className="dashboard-nav" aria-label="Ana menü">
          <Link href="/dashboard">Genel Bakış</Link>
          <a className="active" href="#domains">Web Siteleri</a>
        </nav>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><div><Link href="/dashboard" className="topbar-muted">← Genel bakış</Link><strong>{website.name}</strong></div><span className="account-role">{website.status}</span></header>
        <div className="dashboard-content">
          <p className="eyebrow">WEB SİTESİ AYARLARI</p>
          <h1>{website.name}</h1>
          <p className="dashboard-intro"><a href={website.primaryUrl} target="_blank" rel="noreferrer">{website.primaryUrl}</a></p>
          <p className="website-widget-link"><Link href={`/dashboard/websites/${params.id}/widget`}>Widget ayarlarını yönet →</Link></p>
          <section className="dashboard-section" id="domains">
            <div className="dashboard-section-heading"><div><p className="eyebrow">ALAN ADI GÜVENLİĞİ</p><h2>Alan adı doğrulaması</h2></div></div>
            <p className="dashboard-intro domain-help">Alan adının DNS yönetimine VESPER TXT kaydı ekleyerek bu alan adını kontrol ettiğinizi kanıtlayın. DNS değişikliklerinin yayılması zaman alabilir.</p>
            {message && <p className="domain-message" role="status">{message}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {website.domains.length === 0 ? <div className="dashboard-empty"><strong>Bu web sitesi için alan adı kaydı bulunamadı.</strong></div> : (
              <div className="domain-list">
                {website.domains.map((domain) => (
                  <article className="domain-row" key={domain.id}>
                    <div className="domain-row-main">
                      <strong>{domain.hostname}{domain.isPrimary ? " · Birincil" : ""}</strong>
                      <span className={domain.verificationStatus === "verified" ? "domain-verified" : "domain-unverified"}>{domain.verificationStatus === "verified" ? "Doğrulandı" : "Doğrulanmadı"}</span>
                    </div>
                    {domain.verificationStatus !== "verified" && (
                      <div className="domain-actions">
                        <button disabled={busyDomain === domain.id} onClick={() => void createVerification(domain.id)}>{busyDomain === domain.id ? "İşleniyor…" : "TXT kaydı oluştur"}</button>
                        <button className="secondary" disabled={busyDomain === domain.id} onClick={() => void checkVerification(domain.id)}>DNS kaydını kontrol et</button>
                      </div>
                    )}
                    {domain.verifiedAt && <small className="domain-date">Doğrulama tarihi: {new Date(domain.verifiedAt).toLocaleString("tr-TR")}</small>}
                    {instructions?.domainId === domain.id && (
                      <div className="dns-instructions">
                        <p>DNS sağlayıcınızda aşağıdaki TXT kaydını oluşturun:</p>
                        <dl><dt>Kayıt türü</dt><dd>{instructions.recordType}</dd><dt>Ad / Host</dt><dd><code>{instructions.recordName}</code></dd><dt>Değer</dt><dd><code>{instructions.recordValue}</code></dd></dl>
                        <button className="secondary" onClick={() => { void navigator.clipboard?.writeText(instructions.recordValue); }}>TXT değerini kopyala</button>
                      </div>
                    )}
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
