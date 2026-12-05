const API = "https://api.github.com";
const ATTEMPTS = 3;

export const createGitHub = (token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN ?? "") => {
  if (!token) throw new Error("GITHUB_TOKEN ausente");
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "devpedia-catalog",
  };

  const request = async (url, init = {}) => {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(url, { ...init, headers: { ...headers, ...init.headers } });
      if (res.ok) return res.status === 204 ? null : res.json();
      if (attempt >= ATTEMPTS || res.status < 500) {
        throw new Error(`GitHub ${init.method ?? "GET"} ${url} → HTTP ${res.status}: ${await res.text()}`);
      }
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  };

  const graphql = async (query, variables) => {
    const json = await request(`${API}/graphql`, { method: "POST", body: JSON.stringify({ query, variables }) });
    if (json.errors) throw new Error(`GraphQL: ${JSON.stringify(json.errors)}`);
    return json.data;
  };

  const rest = (path, init) => request(`${API}${path}`, init);

  return { graphql, rest };
};

export const parseRepo = (full = process.env.GITHUB_REPOSITORY ?? "ApenasGabs/devpedia") => {
  const [owner, name] = full.split("/");
  return { owner, name, full };
};
