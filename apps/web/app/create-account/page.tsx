"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export default function CreateAccountPage() {
  const [token, setToken] = useState("");

  useEffect(() => {
    const suppliedToken = new URLSearchParams(window.location.search).get("token");
    if (suppliedToken) setToken(suppliedToken);
  }, []);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setStatus("error");
      setMessage("Parolalar birbiriyle eşleşmiyor.");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/applications/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message ?? result?.error?.message ?? "Hesap oluşturulamadı.");
      setStatus("success");
      setMessage("Hesabınız oluşturuldu. Artık VESPER giriş ekranından oturum açabilirsiniz.");
      setToken("");
      setPassword("");
      setConfirmation("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.");
    }
  }

  return (
    <main className="apply-shell">
      <nav className="apply-nav"><a className="brand" href="/">VESPER<span>.</span></a><a href="/">Ana sayfa</a></nav>
      <section className="apply-panel">
        <p className="eyebrow">HESAP KURULUMU</p>
        <h1>VESPER hesabınızı oluşturun.</h1>
        <p className="apply-intro">Başvurunuz onaylandıysa size iletilen tek kullanımlık bağlantı kodunu ve yeni parolanızı girin.</p>
        <form className="apply-form" onSubmit={submit}>
          <label>Hesap oluşturma kodu<input value={token} onChange={(event) => setToken(event.target.value)} required autoComplete="one-time-code" /></label>
          <label>Parola<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={128} autoComplete="new-password" /></label>
          <p className="apply-footnote">Parolanız en az 12, en fazla 128 karakter olmalıdır.</p>
          <label>Parolayı tekrar girin<input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={12} maxLength={128} autoComplete="new-password" /></label>
          <button type="submit" disabled={status === "sending"}>{status === "sending" ? "Hesap oluşturuluyor…" : "Hesabımı oluştur"}</button>
          {message && <p role="status" className={status === "error" ? "apply-error" : "apply-message"}>{message}</p>}
        </form>
        <p className="apply-footnote">Bağlantılar tek kullanımlıktır ve 48 saat sonra geçerliliğini kaybeder.</p>
      </section>
    </main>
  );
}
