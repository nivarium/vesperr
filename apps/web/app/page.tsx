const features = [
  ["Live chat", "Bring website visitors and your team into one focused inbox."],
  ["AI assistance", "Help your team respond faster with contextual AI assistance."],
  ["Automation", "Build consistent workflows for repetitive support operations."]
];

export default function HomePage() {
  return (
    <main className="shell">
      <nav className="nav">
        <a className="brand" href="/">VESPER<span>.</span></a>
        <a className="nav-link" href="#platform">Platform</a>
      </nav>
      <section className="hero">
        <p className="eyebrow">CUSTOMER COMMUNICATION PLATFORM</p>
        <h1>Live chat, AI and automation in one platform.</h1>
        <p className="intro">Manage your website customer communication from one place. Stay connected with visitors and help your team deliver better support.</p>
        <a className="cta" href="#platform">Explore the platform <span aria-hidden="true">↗</span></a>
        <div className="preview" aria-label="Product preview placeholder">
          <div className="preview-bar"><i /><i /><i /><span>VESPER workspace</span></div>
          <div className="preview-body">
            <aside><b>VESPER</b><small>Overview</small><small>Inbox</small><small>Visitors</small><small>Websites</small></aside>
            <div className="preview-content"><small>WORKSPACE OVERVIEW</small><h2>Your customer conversations.</h2><div className="preview-cards"><div /><div /><div /></div><div className="preview-line" /></div>
          </div>
        </div>
      </section>
      <section id="platform" className="features">
        <p className="eyebrow">ONE CONNECTED WORKSPACE</p>
        <h2>Everything your support team needs.</h2>
        <div className="feature-grid">{features.map(([title, description]) => <article key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>
      <footer>© {new Date().getFullYear()} VESPER. All rights reserved.</footer>
    </main>
  );
}
