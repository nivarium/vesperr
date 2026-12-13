"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
type Application = { id: string; applicantName: string; email: string; desiredPlan: string; status: string; websites: { websiteUrl: string; reviewStatus: string }[] };
type Website = { id: string; businessName: string; name: string; primaryUrl: string; status: string; domains: { hostname: string; verificationStatus: string }[] };

export default function AdminReviewsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [appResponse, siteResponse] = await Promise.all([
        fetch(`${API_URL}/admin/applications`, { credentials: "include" }),
        fetch(`${API_URL}/admin/websites?status=pending_review`, { credentials: "include" })
      ]);
      if (appResponse.status === 401 || siteResponse.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!appResponse.ok || !siteResponse.ok) throw new Error("İnceleme kuyruğu yüklenemedi.");
      const [appData, siteData] = await Promise.all([appResponse.json(), siteResponse.json()]);
      setApplications(appData.data.applications);
      setWebsites(siteData.data.websites);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bir hata oluştu.");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function decideApplication(id: string, decision: "approve" | "reject" | "request_info") {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`${API_URL}/admin/applications/${id}/decision`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message ?? "Başvuru kararı kaydedilemedi.");
      if (result.data.result.oneTimeLinkToken) {
        const url = `${window.location.origin}/create-account?token=${encodeURIComponent(result.data.result.oneTimeLinkToken)}`;
        window.prompt("Bu tek kullanımlık bağlantıyı güvenli kanaldan başvuru sahibine iletin:", url);
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bir hata oluştu.");
    } finally { setBusyId(""); }
  }

  async function decideWebsite(id: string, decision: "approve" | "reject") {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`${API_URL}/admin/websites/${id}/review`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message ?? "Web sitesi kararı kaydedilemedi.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bir hata oluştu.");
    } finally { setBusyId(""); }
  }

  async function logout() {
    await fetch(`${API_URL}/admin/auth/logout`, { method: "POST", credentials: "include" });
    window.location.assign("/admin/login");
  }

  return (
    <main className="admin-shell">
      <header className="admin-header"><a className="brand" href="/">VESPER<span>.</span></a><div><span>Yönetim / İncelemeler</span><button onClick={logout}>Çıkış</button></div></header>
      <section className="admin-content">
        <p className="eyebrow">VESPER OPERATIONS</p>
        <h1>İnceleme merkezi</h1>
        <p className="admin-muted">Yeni başvuruları ve hesaplara bağlı web sitelerini buradan değerlendirin.</p>
        {error && <p role="alert" className="apply-error">{error}</p>}
        <section className="admin-section">
          <div className="admin-section-heading"><h2>Başvurular</h2><span>{applications.length} kayıt</span></div>
          {applications.length === 0 && <p className="admin-empty">Bekleyen başvuru bulunmuyor.</p>}
          {applications.map((item) => <article className="admin-item" key={item.id}>
            <div className="admin-item-main"><h3>{item.applicantName} <small>{item.desiredPlan.toUpperCase()}</small></h3><p>{item.email}</p>{item.websites.map((site) => <a key={site.websiteUrl} href={site.websiteUrl} target="_blank" rel="noreferrer">{site.websiteUrl}</a> )}<span className="admin-status">{item.status}</span></div>
            <div className="admin-actions"><button disabled={busyId === item.id} onClick={() => void decideApplication(item.id, "approve")}>Onayla</button><button disabled={busyId === item.id} onClick={() => void decideApplication(item.id, "request_info")}>Bilgi iste</button><button className="subtle" disabled={busyId === item.id} onClick={() => void decideApplication(item.id, "reject")}>Reddet</button></div>
          </article>)}
        </section>
        <section className="admin-section">
          <div className="admin-section-heading"><h2>Web sitesi incelemeleri</h2><span>{websites.length} kayıt</span></div>
          {websites.length === 0 && <p className="admin-empty">Bekleyen web sitesi bulunmuyor.</p>}
          {websites.map((site) => <article className="admin-item" key={site.id}>
            <div className="admin-item-main"><h3>{site.businessName}</h3><a href={site.primaryUrl} target="_blank" rel="noreferrer">{site.primaryUrl}</a><span className="admin-status">{site.status} · {site.domains.map((d) => d.verificationStatus).join(", ")}</span></div>
            <div className="admin-actions"><button disabled={busyId === site.id} onClick={() => void decideWebsite(site.id, "approve")}>Onayla</button><button className="subtle" disabled={busyId === site.id} onClick={() => void decideWebsite(site.id, "reject")}>Reddet</button></div>
          </article>)}
        </section>
      </section>
    </main>
  );
}
