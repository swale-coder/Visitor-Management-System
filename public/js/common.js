const API_BASE = window.location.origin;

const Api = {
  async post(path, body, opts = {}) {
    const headers = { ...(opts.json !== false ? { "Content-Type": "application/json" } : {}) };
    const token = localStorage.getItem("amc_token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(API_BASE + path, {
      method: "POST",
      headers,
      body: opts.json === false ? body : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  },
  async get(path) {
    const headers = {};
    const token = localStorage.getItem("amc_token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(API_BASE + path, { headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  },
};

function renderHeader(subtitle) {
  return `
  <header class="amc-header text-white shadow-md">
    <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="bg-white/15 rounded-lg w-10 h-10 flex items-center justify-center font-bold text-lg">AMC</div>
        <div>
          <div class="font-semibold leading-tight text-sm sm:text-base">AMC Smart Visitor Management System</div>
          ${subtitle ? `<div class="text-xs text-blue-100">${subtitle}</div>` : ""}
        </div>
      </div>
      <div class="text-xs text-blue-100 text-right hidden sm:block">
        Ahmedabad Municipal Corporation<br/>
        <span class="font-medium text-white">Powered by Aiventra AI</span>
      </div>
    </div>
  </header>`;
}

function renderFooter() {
  return `
  <footer class="text-center text-xs text-gray-500 py-6 mt-10">
    <div>&copy; ${new Date().getFullYear()} Ahmedabad Municipal Corporation</div>
    <div class="mt-1 font-medium text-[var(--amc-blue)]">Powered by Aiventra AI</div>
  </footer>`;
}

function toast(msg, type = "info") {
  const colors = { info: "bg-slate-800", error: "bg-red-600", success: "bg-emerald-600" };
  const el = document.createElement("div");
  el.className = `${colors[type]} fixed bottom-5 left-1/2 -translate-x-1/2 text-white px-4 py-2 rounded-lg shadow-lg text-sm z-50`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
