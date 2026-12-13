"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiRequest } from "../../../../lib/api";

type Conversation = { id: string; websiteName: string; visitorName: string | null; visitorEmail: string | null; status: string; assignedToUserId: string | null };
type Assignee = { id: string; displayName: string | null; email: string; role: string };
type Message = { id: string; senderType: string; senderUserId: string | null; body: string; createdAt: string };
type Note = { id: string; authorUserId: string; body: string; createdAt: string };

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [messageBody, setMessageBody] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const result = await apiRequest<{ conversation: Conversation; messages: Message[]; internalNotes: Note[]; assignees: Assignee[] }>(`/conversations/${params.id}`);
    setConversation(result.conversation);
    setMessages(result.messages ?? []);
    setNotes(result.internalNotes ?? []);
    setAssignees(result.assignees ?? []);
  }, [params.id]);

  useEffect(() => {
    void load().catch(() => router.replace("/dashboard/inbox"));
  }, [load, router]);

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!messageBody.trim()) return;
    setBusy(true); setError("");
    try {
      await apiRequest(`/conversations/${params.id}/messages`, { method: "POST", body: JSON.stringify({ body: messageBody }) });
      setMessageBody(""); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Mesaj gönderilemedi."); }
    finally { setBusy(false); }
  }

  async function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteBody.trim()) return;
    setBusy(true); setError("");
    try {
      await apiRequest(`/conversations/${params.id}/notes`, { method: "POST", body: JSON.stringify({ body: noteBody }) });
      setNoteBody(""); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Not kaydedilemedi."); }
    finally { setBusy(false); }
  }

  async function changeAssignee(userId: string) {
    setBusy(true); setError("");
    try {
      await apiRequest(`/conversations/${params.id}/assignment`, {
        method: "PATCH",
        body: JSON.stringify({ userId: userId || null })
      });
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Atama güncellenemedi."); }
    finally { setBusy(false); }
  }

  async function changeStatus(status: string) {
    setBusy(true); setError("");
    try { await apiRequest(`/conversations/${params.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Durum güncellenemedi."); }
    finally { setBusy(false); }
  }

  if (!conversation) return <main className="dashboard-loading"><span className="brand">VESPER<span>.</span></span><p>Konuşma yükleniyor…</p></main>;

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar"><Link className="brand" href="/">VESPER<span>.</span></Link><p className="sidebar-caption">ÇALIŞMA ALANI</p><nav className="dashboard-nav"><Link href="/dashboard">Genel Bakış</Link><Link className="active" href="/dashboard/inbox">Gelen Kutusu</Link></nav></aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><div><Link className="topbar-muted" href="/dashboard/inbox">← Gelen Kutusu</Link><strong>{conversation.visitorName || conversation.visitorEmail || "Anonim ziyaretçi"}</strong></div><span className="account-role">{conversation.websiteName}</span></header>
        <div className="dashboard-content">
          <div className="conversation-heading"><div><p className="eyebrow">KONUŞMA</p><h1>{conversation.visitorName || "Ziyaretçi"}</h1><p className="dashboard-intro">{conversation.visitorEmail || "E-posta paylaşılmadı"} · {conversation.websiteName}</p></div><div className="conversation-status-actions"><label className="conversation-assignee">Sorumlu
              <select aria-label="Konuşma sorumlusu" disabled={busy} value={conversation.assignedToUserId ?? ""} onChange={(event) => void changeAssignee(event.target.value)}>
                <option value="">Atanmamış</option>
                {assignees.map((assignee) => <option key={assignee.id} value={assignee.id}>{assignee.displayName || assignee.email}</option>)}
              </select>
            </label><button disabled={busy} onClick={() => void changeStatus(conversation.status === "resolved" ? "open" : "resolved")}>{conversation.status === "resolved" ? "Yeniden aç" : "Çözüldü olarak işaretle"}</button><button disabled={busy} onClick={() => void changeStatus("archived")}>Arşivle</button></div></div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="conversation-columns">
            <section className="conversation-thread"><h2>Mesajlar</h2><div className="message-list">{messages.length === 0 ? <p className="inbox-empty">Henüz mesaj bulunmuyor.</p> : messages.map((message) => <article className={`message-bubble ${message.senderType === "agent" ? "agent" : "visitor"}`} key={message.id}><small>{message.senderType === "agent" ? "Ekip" : message.senderType === "visitor" ? "Ziyaretçi" : message.senderType}</small><p>{message.body}</p><time>{new Date(message.createdAt).toLocaleString("tr-TR")}</time></article>)}</div><form className="conversation-composer" onSubmit={submitMessage}><textarea value={messageBody} onChange={(event) => setMessageBody(event.target.value)} placeholder="Yanıtınızı yazın…" rows={3} maxLength={5000} required/><button disabled={busy || !messageBody.trim()} type="submit">Yanıt gönder</button></form></section>
            <aside className="internal-notes"><h2>İç notlar</h2><p className="dashboard-intro">Bu notları yalnızca işletme ekibiniz görebilir.</p><div className="note-list">{notes.map((note) => <article key={note.id}><p>{note.body}</p><time>{new Date(note.createdAt).toLocaleString("tr-TR")}</time></article>)}</div><form onSubmit={submitNote}><textarea value={noteBody} onChange={(event) => setNoteBody(event.target.value)} rows={3} maxLength={5000} placeholder="Ekip için özel not…" required/><button disabled={busy || !noteBody.trim()} type="submit">Not ekle</button></form></aside>
          </div>
        </div>
      </section>
    </main>
  );
}
