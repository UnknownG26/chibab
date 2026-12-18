"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { theme } from "../../theme";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "14px",
  margin: "10px 0",
  borderRadius: "12px",
  border: "1px solid " + theme.border,
  fontSize: "16px",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setError("Wrong email or password.");
    router.push("/admin");
  }

  return (
    <main style={{ background: theme.background, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "system-ui, sans-serif", color: theme.text }}>
      <div style={{ background: theme.card, width: "100%", maxWidth: "400px", borderRadius: theme.radius, border: "1px solid " + theme.border, padding: "32px 24px" }}>
        <h1 style={{ margin: "0 0 4px", fontSize: "24px", color: theme.primary }}>Admin Login</h1>
        <p style={{ margin: "0 0 16px", color: theme.muted }}>Sign in to see orders</p>

        <input style={inputStyle} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input
          style={inputStyle}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{ width: "100%", background: theme.primary, color: "#fff", border: "none", borderRadius: "999px", padding: "14px", fontSize: "16px", cursor: "pointer", marginTop: "8px" }}
        >
          {loading ? "Logging in..." : "Log in"}
        </button>

        {error && <p style={{ color: "#C0392B", marginTop: "12px" }}>{error}</p>}
      </div>
    </main>
  );
}