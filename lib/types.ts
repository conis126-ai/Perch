export type Status = "idea" | "producing" | "editing" | "published";

export const STATUSES: { id: Status; label: string; hint: string }[] = [
  { id: "idea", label: "아이디어", hint: "떠오른 생각을 적어 두세요" },
  { id: "producing", label: "제작 중", hint: "촬영·디자인 작업 중" },
  { id: "editing", label: "편집", hint: "다듬는 중" },
  { id: "published", label: "업로드", hint: "공개 완료" },
];

export type Item = {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  reference_url: string | null;
  due_date: string | null;
  thumbnail_path: string | null;
  status: Status;
  position: number;
  created_at: string;
  updated_at: string;
};
