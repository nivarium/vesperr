"use client";

import { FormEvent, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export default function ApplyPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [websites, setWebsites] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setStatus("sending");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = {
      applicantName: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      businessName: String(form.get("business") ?? ""),
      desiredPlan: String(form.get("plan") ?? "standard"),
      websites: websites.split(/[\n,;]/).map((value) => value.trim()).filter(Boolean),
      message: String(form.get("message") ?? "")
    };
    try {
      const response = await fetch(`${API_URL}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message ?? result?.error?.message ?? "Başvuru gönderilemedi.");
      setStatus("success");
      setMessage("Başvurunuz alındı. VESPER ekibi web sitelerinizi inceleyip sizinle iletişime geçecek.");
      formElement.reset();
      setWebsites("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.");
    }
  }

  return (
    <main className="apply-shell">
      <nav className="apply-nav"><a className="brand" href="/">VESPER<span>.</span></a><a href="/">Ana sayfa</a></nav>
      <section className="apply-panel">
        <p className="eyebrow">VESPER'E KATILIN</p>
        <h1>İşletmeniz için başvuru oluşturun.</h1>
        <p className="apply-intro">Başvurunuz ekibimiz tarafından incelenir. Web siteniz uygun bulunduğunda hesap oluşturma bağlantınız gönderilir.</p>
        <form className="apply-form" onSubmit={submit}>
          <label>Adınız soyadınız<input name="name" required minLength={2} maxLength={160} autoComplete="name" /></label>
          <label>E-posta adresiniz<input name="email" type="email" required maxLength={320} autoComplete="email" /></label>
          <label>İşletme adı <span>(isteğe bağlı)</span><input name="business" maxLength={180} autoComplete="organization" /></label>
          <label>Web sitesi adresleri <span>(her satıra bir adres)</span><textarea value={websites} onChange={(event) => setWebsites(event.target.value)} required rows={3} placeholder="https://ornek.com" /></label>
          <label>İlgilendiğiniz paket<select name="plan" defaultValue="standard"><option value="free">FREE</option><option value="standard">STANDARD</option><option value="pro">PRO</option><option value="ultra">ULTRA</option></select></label>
          <label>Ek bilgi <span>(isteğe bağlı)</span><textarea name="message" rows={3} maxLength={2000} /></label>
          <button type="submit" disabled={status === "sending"}>{status === "sending" ? "Gönderiliyor…" : "Başvuruyu gönder"}</button>
          {message && <p role="status" className={status === "error" ? "apply-error" : "apply-message"}>{message}</p>}
        </form>
        <p className="apply-footnote">Başvuru göndermek otomatik hesap oluşturmaz. Her web sitesi VESPER ekibi tarafından değerlendirilir.</p>
      </section>
    </main>
  );
}
