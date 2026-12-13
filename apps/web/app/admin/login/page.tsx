"use client";

import { FormEvent, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/admin/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message ?? result?.error?.message ?? "Giriş başarısız.");
      window.location.assign("/admin/reviews");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Giriş yapılamadı.");
      setBusy(false);
    }
  }

  return (
    <main className="apply-shell">
      <nav className="apply-nav"><a className="brand" href="/">VESPER<span>.</span></a><span>Yönetim sistemi</span></nav>
      <section className="apply-panel">
        <p className="eyebrow">GÜVENLİ YÖNETİCİ ERİŞİMİ</p>
        <h1>Yönetici girişi.</h1>
        <p className="apply-intro">Bu alan yalnızca yetkilendirilmiş VESPER yöneticileri içindir.</p>
        <form className="apply-form" onSubmit={submit}>
          <label>E-posta<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" /></label>
          <label>Parola<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>
          <button type="submit" disabled={busy}>{busy ? "Kontrol ediliyor…" : "Güvenli giriş yap"}</button>
          {error && <p role="alert" className="apply-error">{error}</p>}
        </form>
      </section>
    </main>
  );
}
