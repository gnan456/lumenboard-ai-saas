"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSession, type AuthSession } from "../lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setError("");
    setLoading(true);
    const body =
      mode === "register"
        ? {
            name: formData.get("name"),
            organizationName: formData.get("organizationName"),
            email: formData.get("email"),
            password: formData.get("password")
          }
        : {
            email: formData.get("email"),
            password: formData.get("password")
          };

    try {
      const response = await fetch(`${API_URL}/v1/auth/${mode}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Authentication failed");
      saveSession(payload.data as AuthSession);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="brand" style={{ marginBottom: 32 }}>
        <span className="brand-mark">
          <Sparkles size={18} />
        </span>
        <span>Lumenboard</span>
      </div>
      <h2>{mode === "register" ? "Create your workspace" : "Welcome back"}</h2>
      <p className="muted">
        Turn scattered team knowledge into searchable projects, decisions, and AI-ready context.
      </p>
      <form action={submit} className="form">
        {mode === "register" && (
          <>
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" name="name" autoComplete="name" required minLength={2} />
            </div>
            <div className="field">
              <label htmlFor="organizationName">Company</label>
              <input id="organizationName" name="organizationName" required minLength={2} />
            </div>
          </>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
        <button className="button" disabled={loading}>
          {loading ? "Working..." : mode === "register" ? "Start workspace" : "Sign in"}
          <ArrowRight size={18} />
        </button>
      </form>
      <button
        className="button secondary"
        style={{ marginTop: 12, width: "100%" }}
        onClick={() => setMode(mode === "register" ? "login" : "register")}
      >
        {mode === "register" ? "Use an existing account" : "Create a new workspace"}
      </button>
    </motion.div>
  );
}
