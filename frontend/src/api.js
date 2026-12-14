const BASE = import.meta.env.VITE_API_URL || "/api";
let token = null;

try {
  token = localStorage.getItem("bh_token");
} catch {
  /* storage blocked */
}

export const tokenStore = {
  get: () => token,
  set: (value) => {
    token = value;
    try {
      localStorage.setItem("bh_token", value);
    } catch {
      /* storage blocked */
    }
  },
  clear: () => {
    token = null;
    try {
      localStorage.removeItem("bh_token");
    } catch {
      /* storage blocked */
    }
  },
};

async function request(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Can't reach the server. Please check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Something went wrong. Please try again.");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => request("GET", p),
  post: (p, b) => request("POST", p, b ?? {}),
  put: (p, b) => request("PUT", p, b ?? {}),
  patch: (p, b) => request("PATCH", p, b ?? {}),
};

/** Send the browser to a payment gateway, given what the server's /orders response says to do. */
export function goToGateway(payment) {
  if (payment.type === "redirect") {
    window.location.assign(payment.url);
    return;
  }
  if (payment.type === "form") {
    const form = document.createElement("form");
    form.method = payment.method || "POST";
    form.action = payment.url;
    Object.entries(payment.fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  }
}
