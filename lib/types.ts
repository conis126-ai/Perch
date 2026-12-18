export type Status = "idea" | "producing" | "editing" | "published";

export const STATUSES: { id: Status; label: string; hint: string }[] = [
  { id: "idea", label: "아이디어", hint: "떠오른 생각을 적어 두세요" },
  { id: "producing", label: "제작 중", hint: "촬영·디자인 작업 중" },
  { id: "editing", label: "편집", hint: "다듬는 중" },
  { id: "published", label: "업로드", hint: "공개 완료" },
];

export type ItemImage = { id: string; path: string; position: number };

/** 카드 하나에 넣을 수 있는 이미지 수 */
export const MAX_IMAGES = 20;

export type Item = {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  reference_url: string | null;
  due_date: string | null;
  /** 대표 이미지 경로 (images 중 하나) */
  thumbnail_path: string | null;
  images: ItemImage[];
  status: Status;
  position: number;
  created_at: string;
  updated_at: string;
};
