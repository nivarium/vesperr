export async function GET() {
  const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
  const script = String.raw`(function () {
  var current = document.currentScript;
  if (!current) return;
  var websiteId = current.getAttribute("data-website-id");
  if (!websiteId) { console.error("VESPER: data-website-id is required."); return; }
  var apiBase = ${JSON.stringify(apiBase)};
  var storageKey = "vesper_widget_" + websiteId;
  var state = { conversationId: null, visitorToken: null, config: null, sending: false };
  try {
    var saved = JSON.parse(window.localStorage.getItem(storageKey) || "null");
    if (saved) { state.conversationId = saved.conversationId || null; state.visitorToken = saved.visitorToken || null; }
  } catch (_) {}

  function request(path, options) {
    return fetch(apiBase + "/api/v1" + path, Object.assign({ credentials: "omit" }, options || {}))
      .then(function (response) { return response.json().then(function (body) {
        if (!response.ok) throw new Error(body && body.error && body.error.message || "Mesaj gönderilemedi.");
        return body.data || body;
      }); });
  }

  request("/public/widget/" + encodeURIComponent(websiteId) + "/config")
    .then(function (config) { state.config = config; mount(); })
    .catch(function (error) { console.warn("VESPER widget could not be loaded:", error.message); });

  function mount() {
    var config = state.config;
    var root = document.createElement("div");
    root.id = "vesper-widget-" + websiteId;
    root.style.cssText = "position:fixed;bottom:20px;" + (config.position === "left" ? "left:20px;" : "right:20px;") + "z-index:2147483000;font-family:Arial,Helvetica,sans-serif;color:#111;";
    var style = document.createElement("style");
    style.textContent = "#" + root.id + " *{box-sizing:border-box}#" + root.id + " .vw-panel{display:none;position:absolute;bottom:64px;" + (config.position === "left" ? "left:0;" : "right:0;") + "width:min(360px,calc(100vw - 32px));height:480px;max-height:70vh;background:#fff;border:1px solid #ddd;border-radius:12px;box-shadow:0 12px 48px #0002;overflow:hidden;flex-direction:column}#" + root.id + " .vw-panel.open{display:flex}#" + root.id + " .vw-head{padding:18px;background:" + config.primaryColor + ";color:#fff;font-size:14px;font-weight:700}#" + root.id + " .vw-messages{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}#" + root.id + " .vw-welcome{font-size:13px;line-height:1.6;color:#555;background:#f4f4f4;padding:12px;border-radius:8px}#" + root.id + " .vw-msg{max-width:85%;padding:10px 12px;border-radius:9px;background:#f1f1f1;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}#" + root.id + " .vw-msg.mine{align-self:flex-end;background:" + config.primaryColor + ";color:#fff}#" + root.id + " .vw-form{display:flex;gap:8px;padding:12px;border-top:1px solid #eee}#" + root.id + " .vw-input{min-width:0;flex:1;border:1px solid #ddd;border-radius:7px;padding:10px;font-size:13px}#" + root.id + " .vw-send{border:0;border-radius:7px;background:" + config.primaryColor + ";color:#fff;padding:0 13px;font-size:12px;cursor:pointer}#" + root.id + " .vw-launch{border:0;border-radius:24px;background:" + config.primaryColor + ";color:#fff;padding:14px 19px;font-size:13px;font-weight:700;box-shadow:0 4px 18px #0002;cursor:pointer}#" + root.id + " .vw-error{padding:0 14px 8px;color:#a22;font-size:11px}#" + root.id + " .vw-brand{padding:7px;text-align:center;color:#999;font-size:9px}";
    document.head.appendChild(style);
    var panel = document.createElement("section");
    panel.className = "vw-panel";
    var head = document.createElement("div"); head.className = "vw-head"; head.textContent = "Mesajlaşma";
    var messages = document.createElement("div"); messages.className = "vw-messages";
    var welcome = document.createElement("div"); welcome.className = "vw-welcome"; welcome.textContent = config.welcomeMessage; messages.appendChild(welcome);
    var error = document.createElement("div"); error.className = "vw-error";
    var knownMessages = {}; var pollTimer = null;
    var form = document.createElement("form"); form.className = "vw-form";
    var input = document.createElement("input"); input.className = "vw-input"; input.placeholder = "Mesajınızı yazın…"; input.maxLength = 5000; input.required = true; input.setAttribute("aria-label","Mesajınız");
    var send = document.createElement("button"); send.className = "vw-send"; send.type = "submit"; send.textContent = "Gönder";
    form.appendChild(input); form.appendChild(send);
    panel.appendChild(head); panel.appendChild(messages); panel.appendChild(error); panel.appendChild(form);
    if (config.showBranding) { var brand = document.createElement("div"); brand.className = "vw-brand"; brand.textContent = "Powered by VESPER"; panel.appendChild(brand); }
    var launch = document.createElement("button"); launch.className = "vw-launch"; launch.type = "button"; launch.textContent = config.launcherText;
    launch.setAttribute("aria-expanded","false");
    launch.addEventListener("click", function () { var open = panel.classList.toggle("open"); launch.setAttribute("aria-expanded", String(open)); if (open) { input.focus(); pollMessages(); if (!pollTimer) pollTimer = window.setInterval(pollMessages, 4000); } else if (pollTimer) { window.clearInterval(pollTimer); pollTimer = null; } });
    root.appendChild(panel); root.appendChild(launch); document.body.appendChild(root);

    function addMessage(text, mine, id) { if (id && knownMessages[id]) return; if (id) knownMessages[id] = true; var item = document.createElement("div"); item.className = "vw-msg" + (mine ? " mine" : ""); item.textContent = text; messages.appendChild(item); messages.scrollTop = messages.scrollHeight; }
    function pollMessages() { if (!state.conversationId || !state.visitorToken) return; request("/conversations/public/widget/" + encodeURIComponent(websiteId) + "/conversations/" + encodeURIComponent(state.conversationId) + "/messages", { headers: { "X-Vesper-Visitor-Token": state.visitorToken } }).then(function (result) { (result.messages || []).forEach(function (message) { if (message.senderType === "agent") addMessage(message.body, false, message.id); }); }).catch(function () {}); }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var body = input.value.trim();
      if (!body || state.sending) return;
      state.sending = true; send.disabled = true; error.textContent = "";
      var operation;
      if (state.conversationId && state.visitorToken) {
        operation = request("/conversations/public/widget/" + encodeURIComponent(websiteId) + "/conversations/" + encodeURIComponent(state.conversationId) + "/messages", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorToken: state.visitorToken, body: body })
        });
      } else {
        operation = request("/conversations/public/widget/" + encodeURIComponent(websiteId) + "/conversations", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorToken: state.visitorToken, message: body })
        }).then(function (result) {
          state.conversationId = result.conversationId;
          if (result.visitorToken) state.visitorToken = result.visitorToken;
          try { window.localStorage.setItem(storageKey, JSON.stringify({ conversationId: state.conversationId, visitorToken: state.visitorToken })); } catch (_) {}
          return result;
        });
      }
      operation.then(function (result) { var sent = result.message || result; addMessage(body, true, sent.id); input.value = ""; pollMessages(); })
        .catch(function (cause) { error.textContent = cause.message || config.offlineMessage; })
        .finally(function () { state.sending = false; send.disabled = false; });
    });
  }
})();`;
  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
