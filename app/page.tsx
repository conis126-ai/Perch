"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import AuthForm from "@/components/AuthForm";
import Board from "@/components/Board";

export default function Home() {
  const supabase = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase) {
    return (
      <main className="center">
        <p className="muted">Supabase 환경변수가 설정되지 않았어요.</p>
      </main>
    );
  }
  if (!ready) return <main className="center"><p className="muted">불러오는 중…</p></main>;
  if (!session) return <AuthForm />;
  return <Board session={session} />;
}
