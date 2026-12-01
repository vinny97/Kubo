import crypto from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { NextFunction, Request, Response } from "express";

// KUBO is normally local-only. When it is deliberately exposed through a hosted
// service, a single owner password keeps the office, its agent controls and its
// integrations behind a signed, HTTP-only session cookie.
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const COOKIE = "kubo_session";

const cookies = (header?: string) => Object.fromEntries((header || "").split(";").map((part) => {
  const i = part.indexOf("=");
  return i < 0 ? [] : [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
}).filter((pair): pair is [string, string] => pair.length === 2));

const fixedEqual = (a: string, b: string) => {
  const aa = Buffer.from(a), bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
};

export interface PasswordGate {
  enabled: boolean;
  middleware(req: Request, res: Response, next: NextFunction): void;
  websocketOk(req: IncomingMessage): boolean;
}

export function createPasswordGate(password = process.env.KUBO_PASSWORD?.trim() || "", secret = process.env.KUBO_SESSION_SECRET || ""): PasswordGate {
  if (!password) return { enabled: false, middleware: (_req, _res, next) => next(), websocketOk: () => true };
  const key = secret || crypto.createHash("sha256").update(password).digest("hex");
  const sign = (expires: string) => crypto.createHmac("sha256", key).update(`kubo:${expires}`).digest("base64url");
  const valid = (raw?: string) => {
    const [version, expires, mac] = String(raw || "").split(".");
    return version === "v1" && /^\d+$/.test(expires || "") && Number(expires) > Date.now() && fixedEqual(mac || "", sign(expires));
  };
  const secure = (req: IncomingMessage) => String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https";
  const loginPage = (error = "") => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign in — KUBO</title><meta name="theme-color" content="#14161c"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14151c;color:#e8e6df;font:15px ui-monospace,SFMono-Regular,Menlo,monospace}.card{width:min(360px,calc(100% - 40px));padding:32px;background:#20222e;border:1px solid #363949;border-radius:16px}.mark{width:12px;height:12px;background:#ffd166;box-shadow:0 0 14px #ffd166;margin-bottom:20px}h1{margin:0 0 10px;font-size:22px}p{color:#a8abb8;line-height:1.55}label{display:grid;gap:8px;margin:22px 0}input{padding:12px;border-radius:8px;border:1px solid #4a4e60;background:#14151c;color:#fff;font:inherit}button{width:100%;padding:12px;border:0;border-radius:8px;background:#ffd166;color:#181818;font:600 14px inherit;cursor:pointer}.error{color:#f99;margin:12px 0 0;font-size:12px}</style><main class="card"><div class="mark"></div><h1>KUBO</h1><p>Enter your owner password to open this private AI workspace.</p><form method="post" action="/login"><label>Password<input name="password" type="password" autocomplete="current-password" autofocus required></label><button>Open KUBO</button>${error ? `<div class="error">${error}</div>` : ""}</form></main></html>`;
  const redirectLogin = (req: Request, res: Response) => {
    const wantsJson = req.path.startsWith("/api/") || req.headers.accept?.includes("application/json");
    if (wantsJson) return res.status(401).json({ error: "Sign in required." });
    return res.redirect("/login");
  };
  return {
    enabled: true,
    websocketOk: (req) => valid(cookies(req.headers.cookie)[COOKIE]),
    middleware(req, res, next) {
      if (req.path === "/healthz") return next();
      if (req.path === "/login" && req.method === "GET") { res.setHeader("Cache-Control", "no-store"); res.type("html").send(loginPage()); return; }
      if (req.path === "/login" && req.method === "POST") {
        if (!fixedEqual(String(req.body?.password || ""), password)) { res.status(401).type("html").send(loginPage("That password wasn’t recognised.")); return; }
        const expires = String(Date.now() + SESSION_MS);
        const value = `v1.${expires}.${sign(expires)}`;
        res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(SESSION_MS / 1000)}${secure(req) ? "; Secure" : ""}`);
        res.redirect("/"); return;
      }
      if (req.path === "/logout" && req.method === "POST") {
        res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure(req) ? "; Secure" : ""}`);
        res.redirect("/login"); return;
      }
      if (valid(cookies(req.headers.cookie)[COOKIE])) return next();
      redirectLogin(req, res);
    },
  };
}
