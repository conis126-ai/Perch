import { checkSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const statusText = {
  ok: { label: "연결됨", tone: "ok" },
  "missing-env": { label: "환경변수 없음", tone: "warn" },
  error: { label: "연결 실패", tone: "error" },
} as const;

export default async function Home() {
  const status = await checkSupabase();
  const s = statusText[status];

  return (
    <main className="wrap">
      <h1>Perch</h1>
      <p className="lead">GitHub · Vercel · Supabase 연결이 끝났어요. 여기서부터 만들어 가면 돼요.</p>

      <ul className="checks">
        <li>
          <span>GitHub</span>
          <span className="pill ok">연결됨</span>
        </li>
        <li>
          <span>Vercel</span>
          <span className="pill ok">배포 중</span>
        </li>
        <li>
          <span>Supabase</span>
          <span className={`pill ${s.tone}`}>{s.label}</span>
        </li>
      </ul>
    </main>
  );
}
