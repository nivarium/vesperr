const features = [
  ["Canlı sohbet", "Web sitenizin ziyaretçilerini ve ekibinizi tek bir gelen kutusunda buluşturun."],
  ["Yapay zekâ", "Bağlama duyarlı yapay zekâ desteğiyle ekibinizin daha hızlı yanıt vermesine yardımcı olun."],
  ["Otomasyon", "Tekrarlanan destek süreçleri için tutarlı iş akışları oluşturun."]
];

export default function HomePage() {
  return (
    <main className="shell">
      <nav className="nav">
        <a className="brand" href="/">VESPER<span>.</span></a>
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}><a className="nav-link" href="#platform">Platform</a><a className="nav-link" href="/login">Giriş yap</a><a className="nav-link" href="/apply">Başvuru yap</a></div>
      </nav>
      <section className="hero">
        <p className="eyebrow">MÜŞTERİ İLETİŞİM PLATFORMU</p>
        <h1>Canlı sohbet, yapay zekâ ve otomasyon tek platformda.</h1>
        <p className="intro">Web sitenizin müşteri iletişimini tek platformdan yönetin. Ziyaretçilerinizle bağlantıda kalın, ekibinizle birlikte daha iyi destek sunun.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}><a className="cta" href="#platform">Platformu keşfedin <span aria-hidden="true">↗</span></a><a className="cta" href="/apply">Başvuru oluştur <span aria-hidden="true">↗</span></a></div>
        <div className="preview" aria-label="Ürün arayüzü önizlemesi">
          <div className="preview-bar"><i /><i /><i /><span>VESPER çalışma alanı</span></div>
          <div className="preview-body">
            <aside><b>VESPER</b><small>Genel Bakış</small><small>Gelen Kutusu</small><small>Ziyaretçiler</small><small>Web Siteleri</small></aside>
            <div className="preview-content"><small>ÇALIŞMA ALANI ÖZETİ</small><h2>Müşteri görüşmeleriniz.</h2><div className="preview-cards"><div /><div /><div /></div><div className="preview-line" /></div>
          </div>
        </div>
      </section>
      <section id="platform" className="features">
        <p className="eyebrow">TEK BİRLEŞİK ÇALIŞMA ALANI</p>
        <h2>Destek ekibinizin ihtiyaç duyduğu her şey.</h2>
        <div className="feature-grid">{features.map(([title, description]) => <article key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>
      <footer>© {new Date().getFullYear()} VESPER. Tüm hakları saklıdır.</footer>
    </main>
  );
}
