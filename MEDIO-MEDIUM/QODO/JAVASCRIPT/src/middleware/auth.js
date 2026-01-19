import {
  createSession,
  destroySession,
  getUserBySession,
  verifyPassword,
  hashPassword,
} from "../auth.js";
import { query } from "../db.js";
import { config } from "../config.js";

export async function attachUser(req, res, next) {
  const sid = req.cookies.sid;
  if (!sid) return next();
  const user = await getUserBySession(sid);
  if (user) req.user = user;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "No autenticado" });
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "No autenticado" });
    if (req.user.role !== role)
      return res.status(403).json({ error: "No autorizado" });
    next();
  };
}

export async function login(email, password) {
  const { rows } = await query(
    "SELECT id, name, email, password_hash, role FROM users WHERE email=$1",
    [email]
  );
  const user = rows[0];
  if (!user) return null;
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function handleLogin(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ error: "Email y password requeridos" });
  const user = await login(email, password);
  if (!user) return res.status(401).json({ error: "Credenciales inválidas" });
  const sid = createSession(user);
  res.cookie("sid", sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 3600 * 1000,
  });
  res.json({ user });
}

export async function handleLogout(req, res) {
  const sid = req.cookies.sid;
  if (sid) destroySession(sid);
  res.clearCookie("sid");
  res.json({ ok: true });
}

export async function handleRegister(req, res) {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password)
    return res.status(400).json({ error: "name, email, password requeridos" });
  const { rows: exists } = await query("SELECT 1 FROM users WHERE email=$1", [
    email,
  ]);
  if (exists.length)
    return res.status(409).json({ error: "Email ya registrado" });
  const password_hash = await hashPassword(password);
  const { rows } = await query(
    "INSERT INTO users(name, email, password_hash, role) VALUES($1,$2,$3,$4) RETURNING id, name, email, role",
    [name, email, password_hash, "USER"]
  );
  const user = rows[0];
  const sid = createSession(user);
  res.cookie("sid", sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 3600 * 1000,
  });
  res.status(201).json({ user });
}

export function me(req, res) {
  if (!req.user) return res.status(401).json({ error: "No autenticado" });
  res.json({ user: req.user });
}
