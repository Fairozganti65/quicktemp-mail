(() => {
  "use strict";
  const cfg = window.QUICKTEMP_CONFIG;
  const API = cfg.mailApiBase;
  const $ = (id) => document.getElementById(id);
  const state = {
    address:null, password:null, token:null, accountId:null, expiresAt:null,
    poller:null, timer:null, busy:false, messages:[], latestOtp:null, latestOtpMeta:null,
    notifiedOtpKey:null
  };
  const sessionKey = "quicktemp_session_v1";

  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 2800);
  }
  function randomString(n=12) {
    const chars="abcdefghjkmnpqrstuvwxyz23456789"; let out="";
    const bytes=new Uint8Array(n); crypto.getRandomValues(bytes);
    for(const b of bytes) out+=chars[b%chars.length]; return out;
  }
  async function api(path, options={}) {
    const headers = { "Accept":"application/ld+json", ...(options.headers||{}) };
    if(options.body && !headers["Content-Type"]) headers["Content-Type"]="application/merge-patch+json";
    if(state.token) headers["Authorization"]=`Bearer ${state.token}`;
    const res = await fetch(`${API}${path}`, {...options, headers});
    if(!res.ok) {
      let detail=""; try { const j=await res.json(); detail=j.detail||j.message||""; } catch {}
      throw new Error(detail || `Email provider returned ${res.status}`);
    }
    if(res.status===204) return null;
    try {
      return await res.json();
    } catch {
      throw new Error("The email provider returned an unexpected response. Please try again later.");
    }
  }
  function stripHtml(html) {
    if(!html) return "";
    const tmp = document.createElement("div");
    tmp.innerHTML = String(html);
    return (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim();
  }
  function extractOtp(text) {
    if(!text) return null;
    const src = String(text);
    // 1. Prefer codes near OTP / verification / code keywords
    const kwMatch = src.match(/(?:otp|verification|verify|code|pin|passcode|auth(?:entication)?|security)[^\d]{0,24}([A-Z0-9]{4,8}|\d{4,8})\b/i);
    if(kwMatch) {
      const candidate = kwMatch[1];
      if(!/^20\d{2}$/.test(candidate)) return candidate;
    }
    // 2. Standalone 4-8 digit numeric code (avoiding CSS hex/years when possible)
    const numMatches = src.match(/(?<![#\w.-])\d{4,8}(?![\w.-])/g);
    if(numMatches && numMatches.length) {
      const nonYear = numMatches.find(n => !/^20[0-3]\d$/.test(n));
      return nonYear || numMatches[0];
    }
    return null;
  }
  function renderOtpBanner() {
    const banner = $("otpBanner");
    if(!banner) return;
    if(!state.latestOtp) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $("otpCodeValue").textContent = state.latestOtp;
    $("otpSourceText").textContent = state.latestOtpMeta || "Detected in latest email";
  }
  function setBusy(on) {
    state.busy=on; $("generateBtn").disabled=on;
    $("generateBtn").querySelector("span").textContent=on?"Creating inbox…":(state.address?"Generate New Email":"Generate Email");
  }
  function updateAddress() {
    $("emailAddress").textContent=state.address||"Click generate to create your address";
    $("copyBtn").disabled=!state.address;
    $("newBtn").disabled=!state.address||state.busy;
    $("refreshBtn").disabled=!state.address;
    $("statusText").textContent=state.address?"Inbox active":"Not generated yet";
    $("statusDot").classList.toggle("active",!!state.address);
  }
  function stopTimers() { clearInterval(state.poller); clearInterval(state.timer); state.poller=null; state.timer=null; }
  function saveSession() {
    try { sessionStorage.setItem(sessionKey, JSON.stringify({
      address:state.address,password:state.password,token:state.token,accountId:state.accountId,expiresAt:state.expiresAt
    })); } catch {}
  }
  function clearSession() { try { sessionStorage.removeItem(sessionKey); } catch {} }
  function startTimers() {
    stopTimers();
    state.timer=setInterval(tick,1000); tick();
    state.poller=setInterval(loadMessages, cfg.pollIntervalMs);
  }
  function tick() {
    if(!state.expiresAt) { $("timer").textContent=`${String(cfg.defaultLifetimeMinutes).padStart(2,"0")}:00`; return; }
    const left=Math.max(0,Math.floor((state.expiresAt-Date.now())/1000));
    $("timer").textContent=`${String(Math.floor(left/60)).padStart(2,"0")}:${String(left%60).padStart(2,"0")}`;
    if(left<=0) expireInbox();
  }
  async function deleteAccountBestEffort(accountId, token) {
    if(!accountId || !token) return;
    try {
      await fetch(`${API}/accounts/${encodeURIComponent(accountId)}`, {
        method:"DELETE",
        headers:{ Authorization:`Bearer ${token}` }
      });
    } catch {}
  }
  async function expireInbox() {
    if(!state.address) return;
    stopTimers();
    const oldId=state.accountId, oldToken=state.token;
    state.address=state.password=state.token=state.accountId=state.expiresAt=null;
    state.messages=[]; state.latestOtp=null; state.latestOtpMeta=null; state.notifiedOtpKey=null;
    clearSession(); updateAddress(); renderOtpBanner(); renderMessages([]);
    $("statusText").textContent="Expired";
    $("timer").textContent="00:00";
    await deleteAccountBestEffort(oldId, oldToken);
    toast("This inbox session has expired.");
  }
  async function createInbox() {
    if(state.busy) return;
    setBusy(true);
    const prevId = state.accountId;
    const prevToken = state.token;
    try {
      await window.QuickTempAds.beforeGenerate();
      const domainResponse = await fetch(`${API}/domains?page=1`, {
        headers: { "Accept": "application/ld+json" }
      });
      if (!domainResponse.ok) {
        let hint = "";
        if (domainResponse.status === 403) {
          hint = " Access denied by provider or firewall.";
        } else if (domainResponse.status === 429) {
          hint = " Rate limit reached — wait a moment.";
        }
        throw new Error(`Could not load email domains (HTTP ${domainResponse.status}).${hint} Please try again.`);
      }
      const domainData = await domainResponse.json();
      const domains=(domainData["hydra:member"]||[]).filter(d=>d.isActive && !d.isPrivate);
      if(!domains.length) throw new Error("No public email domains are currently available. Please try again later.");
      const domain=domains[Math.floor(Math.random()*domains.length)].domain;
      const address=`${randomString(12)}@${domain}`;
      const password=`Qtm-${randomString(24)}-9!`;
      const account=await fetch(`${API}/accounts`,{
        method:"POST",headers:{"Content-Type":"application/ld+json","Accept":"application/ld+json"},
        body:JSON.stringify({address,password})
      });
      if(!account.ok) {
        let msg="Could not create this address. Please try again.";
        try { const e=await account.json(); msg=e.detail||e.message||msg; } catch {}
        throw new Error(msg);
      }
      const tokenData=await fetch(`${API}/token`,{
        method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({address,password})
      }).then(async r=>{if(!r.ok)throw new Error("The inbox was created but sign-in failed. Please generate another address.");return r.json();});
      stopTimers();
      state.address=address; state.password=password; state.token=tokenData.token; state.accountId=account.headers.get("Location")?.split("/").pop()||null;
      if(!state.accountId) {
        const me=await api("/me"); state.accountId=me.id;
      }
      state.expiresAt=Date.now()+cfg.defaultLifetimeMinutes*60*1000;
      state.messages=[]; state.latestOtp=null; state.latestOtpMeta=null; state.notifiedOtpKey=null;
      saveSession(); updateAddress(); renderOtpBanner(); renderMessages([]);
      startTimers(); toast("Your temporary email is ready!");
      if(prevId && prevToken && prevId !== state.accountId) {
        deleteAccountBestEffort(prevId, prevToken);
      }
      await loadMessages();
    } catch(err) {
      console.error(err); toast(err.message||"Something went wrong. Please try again.");
    } finally { setBusy(false); updateAddress(); }
  }
  async function restoreSession() {
    try {
      const saved=JSON.parse(sessionStorage.getItem(sessionKey)||"null");
      if(!saved || !saved.token || !saved.expiresAt || saved.expiresAt<=Date.now()) return;
      Object.assign(state,saved);
      await api("/me");
      updateAddress(); startTimers(); await loadMessages();
    } catch { clearSession(); state.address=state.token=state.accountId=null; updateAddress(); }
  }
  async function loadMessages() {
    if(!state.token || state.busy) return;
    try {
      const data=await api("/messages?page=1");
      const msgs=data["hydra:member"]||[];
      state.messages=msgs;
      // Check newest messages for OTP codes from subject/intro
      let foundOtp = null;
      let foundMeta = null;
      let foundKey = null;
      for (const m of msgs) {
        const combined = `${m.subject || ""} ${m.intro || ""}`;
        const otp = extractOtp(combined);
        if (otp) {
          foundOtp = otp;
          foundMeta = `From ${m.from?.address || "sender"} — ${m.subject || "OTP email"}`;
          foundKey = `${m.id}:${otp}`;
          break;
        }
      }
      if (foundOtp) {
        state.latestOtp = foundOtp;
        state.latestOtpMeta = foundMeta;
        if (state.notifiedOtpKey !== foundKey) {
          state.notifiedOtpKey = foundKey;
          toast(`OTP received: ${foundOtp}`);
        }
      }
      renderOtpBanner();
      renderMessages(msgs);
    } catch(err) { console.warn("Inbox refresh failed:",err); }
  }
  function safeText(value) { return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function formatDate(value) {
    const d=new Date(value); if(Number.isNaN(d.getTime())) return "";
    return d.toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  }
  function renderMessages(messages) {
    $("messageCount").textContent=`${messages.length} message${messages.length===1?"":"s"}`;
    const list=$("messageList");
    if(!messages.length) {
      list.innerHTML='<div class="empty-state"><div class="empty-icon"><svg viewBox="0 0 24 24"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="m4 6 8 7 8-7"/></svg></div><h3>Your inbox is empty</h3><p>Incoming messages will appear here automatically.</p></div>'; return;
    }
    list.innerHTML=messages.map(m=>{
      const otp = extractOtp(`${m.subject || ""} ${m.intro || ""}`);
      const badge = otp ? `<span class="otp-pill" title="Detected OTP">OTP: ${safeText(otp)}</span>` : "";
      return `<div class="message-row" data-id="${safeText(m.id)}"><div><div class="msg-sender">${safeText(m.from?.name||m.from?.address||"Unknown sender")} ${badge}</div><div class="msg-subject">${safeText(m.subject||"(No subject)")}</div><div class="msg-intro">${safeText(m.intro||"Open to read this message")}</div></div><div class="msg-time">${safeText(formatDate(m.createdAt))}</div></div>`;
    }).join("");
    list.querySelectorAll(".message-row").forEach(row=>row.addEventListener("click",()=>openMessage(row.dataset.id)));
  }
  async function openMessage(id) {
    try {
      const m=await api(`/messages/${encodeURIComponent(id)}`);
      const plainText = m.text || stripHtml(Array.isArray(m.html) ? m.html.join(" ") : m.html) || "";
      const otp = extractOtp(`${m.subject || ""} ${m.intro || ""} ${plainText}`);
      if (otp) {
        state.latestOtp = otp;
        state.latestOtpMeta = `From ${m.from?.address || "sender"} — ${m.subject || "OTP email"}`;
        renderOtpBanner();
      }
      $("modalFrom").textContent=`From: ${m.from?.name?m.from.name+" ":""}${m.from?.address||"Unknown"}`;
      $("modalSubject").textContent=m.subject||"(No subject)";
      $("modalDate").textContent=formatDate(m.createdAt);
      const modalOtp = $("modalOtpBox");
      if (modalOtp) {
        if (otp) {
          modalOtp.hidden = false;
          $("modalOtpCode").textContent = otp;
        } else {
          modalOtp.hidden = true;
        }
      }
      // Render plain text only. Do not inject untrusted email HTML into the page.
      $("modalBody").textContent=plainText || "This message has no plain-text body.";
      $("messageModal").hidden=false;
      await api(`/messages/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/merge-patch+json" },
        body: JSON.stringify({ seen: true })
      });
    } catch(err) { toast(err.message||"Could not open this message."); }
  }
  $("generateBtn").addEventListener("click",createInbox);
  $("newBtn").addEventListener("click",createInbox);
  $("refreshBtn").addEventListener("click",()=>{loadMessages();toast("Inbox refreshed.");});
  $("copyBtn").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(state.address);toast("Email address copied!");}catch{toast("Copy is not available in this browser.");}});
  $("copyOtpBtn")?.addEventListener("click",async()=>{
    if(!state.latestOtp) return;
    try{await navigator.clipboard.writeText(state.latestOtp);toast("OTP copied!");}catch{toast("Copy is not available in this browser.");}
  });
  $("modalCopyOtpBtn")?.addEventListener("click",async()=>{
    const code = $("modalOtpCode")?.textContent;
    if(!code) return;
    try{await navigator.clipboard.writeText(code);toast("OTP copied!");}catch{toast("Copy is not available in this browser.");}
  });
  $("modalClose").addEventListener("click",()=>$("messageModal").hidden=true);
  $("messageModal").addEventListener("click",e=>{if(e.target===$("messageModal"))$("messageModal").hidden=true;});
  $("year").textContent=new Date().getFullYear();
  updateAddress(); restoreSession();
})();
