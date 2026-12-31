/* Cookie notice: Google Analytics loads only after the visitor presses Accept.
   Cloudflare Web Analytics uses no cookies and is not affected. */
(function () {
  var ID = "G-YC5H7CDRZV", KEY = "st_cookie_consent", loaded = false, bar = null;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function loadGA() {
    window["ga-disable-" + ID] = false;
    if (loaded) return; loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ID);
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }
  function stopGA() {
    window["ga-disable-" + ID] = true;
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (n.indexOf("_ga") === 0) {
        var host = location.hostname.replace(/^www\./, "");
        ["", "; domain=" + host, "; domain=." + host].forEach(function (d) {
          document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
        });
      }
    });
  }
  var css =
    ".st-cb{position:fixed;left:0;right:0;bottom:0;z-index:39;background:var(--surface,#111a2e);color:var(--fg,#e8edf7);border-top:1px solid var(--line,#26324d);box-shadow:0 -10px 30px -12px rgba(0,0,0,.6);font:400 .92rem/1.45 var(--body,system-ui,sans-serif);padding:12px max(16px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}" +
    ".st-cb-in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}" +
    ".st-cb p{margin:0;flex:1 1 320px;color:var(--muted,#b6c2da)}" +
    ".st-cb-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}" +
    ".st-cb button{min-height:40px;padding:0 18px;border-radius:999px;font:600 .9rem var(--body,system-ui,sans-serif);cursor:pointer}" +
    ".st-cb .st-acc{border:0;background:var(--gold,#2750d6);color:var(--on-gold,#fff)}" +
    ".st-cb .st-dec{border:1px solid var(--line,#3a4868);background:transparent;color:var(--fg,#e8edf7)}" +
    ".st-cb a{color:var(--fg,#e8edf7);text-decoration:underline}" +
    "html.st-cb-open .stc-btn,html.st-cb-open .wa-fab{bottom:calc(var(--st-cb-h,0px) + 16px)}" +
    "@media (min-width:641px){html.st-cb-open .stc-panel{bottom:calc(var(--st-cb-h,0px) + 16px);height:min(560px,calc(100vh - var(--st-cb-h,0px) - 32px))}}" +
    "@media (max-width:640px){html.st-cb-open .stc-btn{bottom:calc(var(--st-cb-h,0px) + 74px)}}" +
    "html.st-cb-open body{padding-bottom:var(--st-cb-h,0px)}";
  function size() {
    if (bar) document.documentElement.style.setProperty("--st-cb-h", bar.offsetHeight + "px");
  }
  function hide() {
    if (bar) { bar.remove(); bar = null; }
    document.documentElement.classList.remove("st-cb-open");
    document.documentElement.style.removeProperty("--st-cb-h");
  }
  function show() {
    if (bar) return;
    if (!document.getElementById("st-cb-css")) {
      var st = document.createElement("style"); st.id = "st-cb-css"; st.textContent = css;
      document.head.appendChild(st);
    }
    bar = document.createElement("div");
    bar.className = "st-cb"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookie notice");
    bar.innerHTML = '<div class="st-cb-in"><p>We use Google Analytics cookies to see how visitors use this site. Cloudflare Web Analytics counts visits without cookies.</p>' +
      '<div class="st-cb-act"><button type="button" class="st-acc">Accept</button><button type="button" class="st-dec">Decline</button>' +
      '<a href="https://skillstribes.com/privacy/">Privacy policy</a></div></div>';
    bar.querySelector(".st-acc").onclick = function () { set("yes"); loadGA(); hide(); };
    bar.querySelector(".st-dec").onclick = function () { set("no"); stopGA(); hide(); };
    document.body.appendChild(bar);
    document.documentElement.classList.add("st-cb-open");
    size();
  }
  addEventListener("resize", size);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (a) { e.preventDefault(); show(); }
  });
  var v = get();
  if (v === "yes") loadGA();
  function start() { if (v !== "yes" && v !== "no") show(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
