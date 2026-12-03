// Skills Tribes website chat assistant (widget).
// Talks to our Cloudflare Worker; the OpenAI key is never in this file.
// Turned on only when the script tag has data-endpoint="https://.../chat".
(function () {
  var script = document.currentScript;
  var ENDPOINT = script && script.getAttribute("data-endpoint");
  if (!ENDPOINT) return;
  // Demo mode: data-bot="<slug>" loads a demo assistant built for a prospect (knowledge on /demo/<slug>/).
  var BOT = script.getAttribute("data-bot") || "";
  var DEMO_CO = script.getAttribute("data-company") || "";
  var DEMO_GREET = script.getAttribute("data-greeting") || "";
  var DEMO_CHIPS = (script.getAttribute("data-chips") || "").split("|").filter(Boolean);
  var AUTO_OPEN = script.hasAttribute("data-open");

  var WA = "923338318082";
  var EMAIL = "info@skillstribes.com";
  var MAX_USER_MSGS = 20;            // per page visit
  var history = [];                  // kept only in this page, never stored
  var userCount = 0;
  var busy = false;

  var css = "" +
    ".stc-btn{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:40;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 18px;border:0;border-radius:999px;background:var(--gold,#2750d6);color:var(--on-gold,#fff);font:600 .95rem var(--body,system-ui,sans-serif);cursor:pointer;box-shadow:0 8px 24px -8px rgba(0,0,0,.5)}" +
    ".stc-btn svg{width:18px;height:18px}" +
    "@media (max-width:640px){.stc-btn{bottom:calc(max(16px,env(safe-area-inset-bottom,0px)) + 58px)}}" +
    ".stc-panel{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:41;width:min(380px,calc(100vw - 32px));height:min(560px,calc(100vh - 32px));display:none;flex-direction:column;background:var(--surface,#fff);color:var(--fg,#101a33);border:1px solid var(--line,#d5ddef);border-radius:16px;box-shadow:0 24px 60px -20px rgba(0,0,0,.55);font:400 .95rem/1.45 var(--body,system-ui,sans-serif);overflow:hidden}" +
    ".stc-panel.open{display:flex}" +
    "@media (max-width:640px){.stc-panel{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0;border:0}}" +
    ".stc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,#d5ddef)}" +
    ".stc-head b{font:600 1rem var(--display,system-ui,sans-serif)}.stc-head small{display:block;color:var(--muted,#4a5878);font-size:.8rem}" +
    ".stc-x{border:0;background:none;color:var(--muted,#4a5878);font-size:1.5rem;line-height:1;cursor:pointer;padding:4px 8px}" +
    ".stc-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}" +
    ".stc-m{max-width:86%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}" +
    ".stc-m a{color:inherit;text-decoration:underline}" +
    ".stc-bot{align-self:flex-start;background:var(--bg,#f6f8fd);border:1px solid var(--line,#d5ddef)}" +
    ".stc-me{align-self:flex-end;background:var(--gold,#2750d6);color:var(--on-gold,#fff)}" +
    ".stc-typing{align-self:flex-start;color:var(--muted,#4a5878);font-size:.85rem}" +
    ".stc-chips{display:flex;flex-wrap:wrap;gap:6px}" +
    ".stc-chip{border:1px solid var(--line,#d5ddef);background:none;color:var(--fg,#101a33);border-radius:999px;padding:6px 10px;font:inherit;font-size:.85rem;cursor:pointer}" +
    ".stc-lead{align-self:stretch;border:1px solid var(--gold,#2750d6);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}" +
    ".stc-lead a{display:block;text-align:center;padding:9px;border-radius:10px;text-decoration:none;font-weight:600}" +
    ".stc-wa{background:var(--gold,#2750d6);color:var(--on-gold,#fff)}.stc-em{border:1px solid var(--line,#d5ddef);color:var(--fg,#101a33)}" +
    ".stc-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line,#d5ddef)}" +
    ".stc-form textarea{flex:1;resize:none;height:42px;max-height:110px;padding:10px;border:1px solid var(--line,#d5ddef);border-radius:10px;background:var(--bg,#f6f8fd);color:var(--fg,#101a33);font:inherit}" +
    ".stc-form button{border:0;border-radius:10px;padding:0 14px;background:var(--gold,#2750d6);color:var(--on-gold,#fff);font-weight:600;cursor:pointer}" +
    ".stc-form button:disabled{opacity:.5;cursor:default}" +
    ".stc-note{padding:0 12px 10px;color:var(--muted,#4a5878);font-size:.75rem}.stc-note a{color:inherit;text-decoration:underline}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // Text with tappable links, built without innerHTML.
  function fill(node, text) {
    // Turn markdown like [label](https://...) or **bold** into plain text before adding links.
    text = String(text)
      .replace(/\[([^\]]*)\]\((?:mailto:)?([^)\s]+)\)/g, "$2")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1");
    var re = /(https?:\/\/[^\s)]+|info@skillstribes\.com)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var raw = m[0].replace(/[.,]+$/, "");
      var a = document.createElement("a");
      a.textContent = raw;
      a.href = raw.indexOf("@") > 0 ? "mailto:" + raw : raw;
      if (!/^https?:\/\/(www\.)?skillstribes\.com/.test(raw) && raw.indexOf("@") < 0) { a.target = "_blank"; a.rel = "noopener nofollow"; }
      node.appendChild(a);
      last = m.index + raw.length;
    }
    if (last < text.length) node.appendChild(document.createTextNode(text.slice(last)));
  }

  var btn = el("button", "stc-btn");
  btn.type = "button";
  btn.setAttribute("aria-label", "Open chat");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  btn.appendChild(document.createTextNode("Ask us"));

  var panel = el("div", "stc-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Skills Tribes chat");
  var head = el("div", "stc-head");
  var title = el("div");
  title.appendChild(el("b", "", BOT ? DEMO_CO : "Skills Tribes"));
  title.appendChild(el("small", "", BOT ? "Demo assistant by Skills Tribes · English, Arabic or Urdu" : "AI assistant · replies in English, Urdu or Arabic"));
  var x = el("button", "stc-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "Close chat");
  head.appendChild(title);
  head.appendChild(x);

  var log = el("div", "stc-log");
  log.setAttribute("aria-live", "polite");
  var form = el("form", "stc-form");
  var input = el("textarea");
  input.placeholder = "Type your question…";
  input.maxLength = 600;
  input.setAttribute("aria-label", "Your message");
  var send = el("button", "", "Send");
  send.type = "submit";
  form.appendChild(input);
  form.appendChild(send);
  var note = el("div", "stc-note", BOT
    ? "Demo built by Skills Tribes from public information on " + DEMO_CO + "'s website. It uses AI and can make mistakes. Chats are not saved. "
    : "This assistant uses AI and can make mistakes. Please don't share sensitive personal information. Details you send for a quote go to our team. ");
  var pl = el("a", "", "Privacy");
  pl.href = "/privacy/";
  note.appendChild(pl);

  panel.appendChild(head);
  panel.appendChild(log);
  panel.appendChild(form);
  panel.appendChild(note);
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  function scroll() { log.scrollTop = log.scrollHeight; }

  function bot(text) {
    var m = el("div", "stc-m stc-bot");
    fill(m, text);
    log.appendChild(m);
    scroll();
  }

  function fallback(text) {
    var m = el("div", "stc-m stc-bot");
    fill(m, text + " WhatsApp: https://wa.me/" + WA + " or email info@skillstribes.com");
    log.appendChild(m);
    scroll();
  }

  function demoLeadCard(lead) {
    var lines = [];
    if (lead.name) lines.push("Name: " + lead.name);
    if (lead.contact) lines.push("Contact: " + lead.contact);
    if (lead.need) lines.push("Needs: " + lead.need);
    var box = el("div", "stc-lead");
    box.appendChild(el("div", "", "In your live assistant, these details would go straight to your team on WhatsApp:"));
    box.appendChild(el("div", "stc-m stc-bot", lines.join("\n")));
    var wa = el("a", "stc-wa", "Like it? Message Skills Tribes");
    wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hello Skills Tribes, we tried the demo assistant for " + DEMO_CO + " and would like to know more about the free trial.");
    wa.target = "_blank"; wa.rel = "noopener";
    box.appendChild(wa);
    log.appendChild(box);
    scroll();
  }

  function leadCard(lead) {
    if (BOT) { demoLeadCard(lead); return; }
    var lines = ["Hello Skills Tribes,"];
    if (lead.name) lines.push("Name: " + lead.name);
    if (lead.company) lines.push("Company: " + lead.company);
    if (lead.country) lines.push("Country: " + lead.country);
    if (lead.contact) lines.push("Contact: " + lead.contact);
    if (lead.need) lines.push("I need: " + lead.need);
    lines.push("(sent from the website chat)");
    var msg = lines.join("\n");
    var box = el("div", "stc-lead");
    box.appendChild(el("div", "", "Tap to send your details to our team:"));
    var wa = el("a", "stc-wa", "Send on WhatsApp");
    wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg);
    wa.target = "_blank"; wa.rel = "noopener";
    var em = el("a", "stc-em", "Send by email");
    em.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Enquiry from the website chat") + "&body=" + encodeURIComponent(msg);
    box.appendChild(wa);
    box.appendChild(em);
    log.appendChild(box);
    scroll();
  }

  var greeted = false;
  function greet() {
    if (greeted) return;
    greeted = true;
    bot(BOT ? (DEMO_GREET || "Hello! How can we help you today?") : "Hello! I can answer questions about Skills Tribes: our HVAC maintenance software, HaulDesk for transport companies, clinic appointments, WhatsApp AI assistants and more. What would you like to know?");
    var chips = el("div", "stc-chips");
    (BOT ? DEMO_CHIPS : ["What does the HVAC software do?", "How does the free pilot work?", "Tell me about HaulDesk", "I want a WhatsApp AI assistant"]).forEach(function (q) {
      var c = el("button", "stc-chip", q);
      c.type = "button";
      c.addEventListener("click", function () { chips.remove(); ask(q); });
      chips.appendChild(c);
    });
    log.appendChild(chips);
  }

  function setBusy(b) {
    busy = b;
    send.disabled = b;
  }

  function ask(text) {
    text = String(text || "").trim().slice(0, 600);
    if (!text || busy) return;
    if (userCount >= MAX_USER_MSGS) {
      fallback("Thanks for chatting! For anything more, please message our team directly.");
      return;
    }
    userCount++;
    var me = el("div", "stc-m stc-me", text);
    log.appendChild(me);
    history.push({ role: "user", content: text });
    var typing = el("div", "stc-typing", "Typing…");
    log.appendChild(typing);
    scroll();
    setBusy(true);

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(BOT ? { bot: BOT, messages: history.slice(-10) } : { messages: history.slice(-10) }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (d) {
      typing.remove();
      if (d && d.reply) {
        history.push({ role: "assistant", content: d.reply });
        bot(d.reply);
        if (d.lead && (d.lead.contact || d.lead.name)) leadCard(d.lead);
      } else if (d && d.limited) {
        fallback("We've had a lot of questions today, so the assistant is resting. Please message our team directly.");
      } else {
        fallback("Sorry, the assistant is not available right now. Please message our team directly.");
      }
    }).catch(function () {
      typing.remove();
      fallback("Sorry, the assistant is not available right now. Please message our team directly.");
    }).then(function () {
      clearTimeout(timer);
      setBusy(false);
    });
  }

  function open() { panel.classList.add("open"); btn.style.display = "none"; greet(); setTimeout(function () { input.focus(); }, 50); }
  function close() { panel.classList.remove("open"); btn.style.display = ""; btn.focus(); }

  btn.addEventListener("click", open);
  x.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("open")) close(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); var t = input.value; input.value = ""; ask(t); });
  window.stcOpen = open;
  if (AUTO_OPEN) setTimeout(open, 600);
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); } });
})();
