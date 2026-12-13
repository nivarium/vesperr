"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiRequest, API_BASE_URL } from "../../../../../lib/api";

type Config = {
  isEnabled: boolean;
  primaryColor: string;
  position: "left" | "right";
  launcherText: string;
  welcomeMessage: string;
  offlineMessage: string;
  showBranding: boolean;
};

export default function WidgetSettingsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<{ config: Config }>(`/websites/${params.id}/widget`)
      .then((result) => { if (active) setConfig(result.config); })
      .catch(() => { if (active) router.replace("/dashboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, router]);

  function update<K extends keyof Config>(key: K, value: Config[K]) {
    setConfig((current) => current ? { ...current, [key]: value } : current);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const result = await apiRequest<{ config: Config }>(`/websites/${params.id}/widget`, {
        method: "PATCH",
        body: JSON.stringify(config)
      });
      setConfig(result.config);
      setMessage("Widget ayarları kaydedildi.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ayarlar kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="dashboard-loading"><span className="brand">VESPER<span>.</span></span><p>Widget ayarları yükleniyor…</p></main>;
  if (!config) return null;

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/">VESPER<span>.</span></Link>
        <p className="sidebar-caption">ÇALIŞMA ALANI</p>
        <nav className="dashboard-nav" aria-label="Ana menü">
          <Link href="/dashboard">Genel Bakış</Link>
          <Link href={`/dashboard/websites/${params.id}`}>Alan adı doğrulaması</Link>
          <a className="active" href="#settings">Widget ayarları</a>
        </nav>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><div><Link className="topbar-muted" href={`/dashboard/websites/${params.id}`}>← Web sitesi</Link><strong>Widget ayarları</strong></div></header>
        <div className="dashboard-content" id="settings">
          <p className="eyebrow">WEB SİTESİNE ÖZEL</p>
          <h1>Canlı sohbet widget'ı.</h1>
          <p className="dashboard-intro">Ziyaretçilerinizin göreceği sohbet başlatıcısını ve karşılama metinlerini yönetin.</p>
          <section className="widget-install"><div><p className="eyebrow">KURULUM</p><h2>Web sitenize ekleyin</h2><p>Bu kodu web sitenizin tüm sayfalarında kapanış &lt;/body&gt; etiketinden önce ekleyin.</p></div><pre><code>{`<script src="${"${API_BASE_URL}"}/widget/loader.js" data-website-id="${"${params.id}"}" async></script>`}</code></pre><button type="button" onClick={() => void navigator.clipboard?.writeText(`<script src="${"${API_BASE_URL}"}/widget/loader.js" data-website-id="${"${params.id}"}" async></script>`)}>Kurulum kodunu kopyala</button></section>
          <form className="widget-settings-form" onSubmit={save}>
            <label className="widget-toggle"><span><strong>Widget etkin</strong><small>Kapalı olduğunda herkese açık widget yapılandırması sunulmaz.</small></span><input type="checkbox" checked={config.isEnabled} onChange={(event) => update("isEnabled", event.target.checked)} /></label>
            <label>Marka rengi<input type="color" value={config.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} /></label>
            <label>Konum<select value={config.position} onChange={(event) => update("position", event.target.value as Config["position"])}><option value="right">Sağ alt</option><option value="left">Sol alt</option></select></label>
            <label>Başlatıcı metni<input value={config.launcherText} maxLength={48} onChange={(event) => update("launcherText", event.target.value)} required /></label>
            <label>Karşılama mesajı<textarea value={config.welcomeMessage} maxLength={500} rows={3} onChange={(event) => update("welcomeMessage", event.target.value)} required /></label>
            <label>Çevrimdışı mesajı<textarea value={config.offlineMessage} maxLength={500} rows={3} onChange={(event) => update("offlineMessage", event.target.value)} required /></label>
            <label className="widget-toggle"><span><strong>VESPER markasını göster</strong><small>Ücretli plan ve marka izinleri ayrıca sunucu tarafında uygulanacaktır.</small></span><input type="checkbox" checked={config.showBranding} onChange={(event) => update("showBranding", event.target.checked)} /></label>
            {message && <p className="domain-message" role="status">{message}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" disabled={saving}>{saving ? "Kaydediliyor…" : "Ayarları kaydet"}</button>
          </form>
        </div>
      </section>
    </main>
  );
}
