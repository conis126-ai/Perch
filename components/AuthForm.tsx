"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function AuthForm() {
  const supabase = getSupabase()!;
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage({ tone: "error", text: translate(error.message) });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) setMessage({ tone: "error", text: translate(error.message) });
      else if (!data.session)
        setMessage({ tone: "ok", text: "확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요." });
    }
    setBusy(false);
  }

  return (
    <main className="center">
      <form className="auth" onSubmit={submit}>
        <h1>Perch</h1>
        <p className="muted">콘텐츠 아이디어부터 업로드까지 한눈에.</p>
        <label>
          이메일
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          비밀번호
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>
        {message && <p className={`notice ${message.tone}`}>{message.text}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "잠시만요…" : mode === "login" ? "로그인" : "가입하기"}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMessage(null);
          }}
        >
          {mode === "login" ? "처음이세요? 가입하기" : "이미 계정이 있어요. 로그인"}
        </button>
      </form>
    </main>
  );
}

function translate(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "이메일 또는 비밀번호가 맞지 않아요.";
  if (/email not confirmed/i.test(msg)) return "메일 인증이 아직 안 됐어요. 받은 메일의 링크를 눌러 주세요.";
  if (/already registered/i.test(msg)) return "이미 가입된 이메일이에요. 로그인해 주세요.";
  if (/rate limit/i.test(msg)) return "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.";
  if (/password/i.test(msg)) return "비밀번호는 6자 이상이어야 해요.";
  return msg;
}
