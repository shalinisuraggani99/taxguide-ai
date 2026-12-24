const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE = rawApiUrl ? `${rawApiUrl.replace(/\/+$/, "")}/api` : "/api";

export function getToken() {
  return localStorage.getItem("taxguide_token");
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("taxguide_token", token);
  } else {
    localStorage.removeItem("taxguide_token");
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      errMsg = data.error || errMsg;
    } catch {
      // ignore json parse error
    }
    const err = new Error(errMsg);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export async function downloadPdfReport({ fy, lang, regime }) {
  const token = getToken();
  const params = new URLSearchParams({ fy, lang, regime });
  const res = await fetch(`${API_BASE}/report/pdf?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("Failed to generate PDF report");
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `TAXGUIDE_AI_Report_FY${fy}_${lang}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
