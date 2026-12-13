"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../lib/api";

type LoginResponse = { user: { id: string; email: string; displayName: string | null } };

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Giriş yapılamadı.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <nav className="auth-nav">
        <Link className="brand" href="/">VESPER<span>.</span></Link>
        <Link href="/apply">Başvuru yap</Link>
      </nav>
      <section className="auth-panel">
        <p className="eyebrow">VESPER ÇALIŞMA ALANI</p>
        <h1>Tekrar hoş geldiniz.</h1>
        <p className="auth-intro">İşletme hesabınıza giriş yaparak web sitelerinizi ve müşteri iletişiminizi yönetin.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            E-posta adresi
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} />
          </label>
          <label>
            Şifre
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={1024} />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" disabled={submitting}>{submitting ? "Giriş yapılıyor…" : "Giriş yap"}</button>
        </form>
        <p className="auth-footnote">Henüz VESPER hesabınız yok mu? <Link href="/apply">Başvuru oluşturun.</Link></p>
      </section>
    </main>
  );
}
