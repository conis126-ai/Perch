# Perch

콘텐츠 아이디어를 **아이디어 → 제작 중 → 편집 → 업로드** 단계로 관리하는 작업 보드예요. Next.js + Supabase로 만들었어요. `main` 브랜치에 코드를 올리면 Vercel이 자동으로 배포해요.

## 내 컴퓨터에서 실행하기

```bash
npm install
cp .env.example .env.local   # Supabase 주소와 공개 키를 채워 넣으세요
npm run dev
```

## 연결된 서비스

- **GitHub**: `conis126-ai/Perch`
- **Vercel**: `perch` 프로젝트 (환경변수에 Supabase 정보가 들어 있어요)
- **Supabase**: `perch` 프로젝트 (서울 리전)

## 데이터베이스

- 표: `content_items` (마이그레이션: `supabase/migrations/`)
- 보안 규칙(RLS)으로 각 사용자는 자기 카드만 읽고 쓸 수 있어요.
