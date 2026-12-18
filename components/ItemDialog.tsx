"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { removeThumbnail, uploadThumbnail } from "@/lib/thumbnails";
import { STATUSES, type Item, type Status } from "@/lib/types";

type Props = {
  item: Item;
  userId: string;
  thumbUrl?: string;
  onClose: () => void;
  onSave: (patch: Partial<Item>, newThumbUrl?: string) => void;
  onDelete: () => void;
};

export default function ItemDialog({ item, userId, thumbUrl, onClose, onSave, onDelete }: Props) {
  const supabase = getSupabase()!;
  const ref = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(item.title);
  const [status, setStatus] = useState<Status>(item.status);
  const [dueDate, setDueDate] = useState(item.due_date ?? "");
  const [url, setUrl] = useState(item.reference_url ?? "");
  const [notes, setNotes] = useState(item.notes);

  // 썸네일: 저장 전까지는 새로 올린 파일을 "임시"로 들고 있다가, 취소하면 지워요.
  const [thumbPath, setThumbPath] = useState<string | null>(item.thumbnail_path);
  const [preview, setPreview] = useState<string | undefined>(thumbUrl);
  const [uploading, setUploading] = useState(false);
  const [thumbError, setThumbError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const pending = useRef<string | null>(null);
  const saved = useRef(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function pick(file: File | undefined) {
    if (!file) return;
    setThumbError(null);
    setUploading(true);
    try {
      const path = await uploadThumbnail(supabase, userId, file);
      await removeThumbnail(supabase, pending.current); // 이번 창에서 먼저 올렸던 임시 파일
      pending.current = path;
      setThumbPath(path);
      setPreview(URL.createObjectURL(file));
    } catch (e) {
      setThumbError((e as Error).message);
    }
    setUploading(false);
  }

  function close() {
    if (!saved.current) removeThumbnail(supabase, pending.current);
    onClose();
  }

  const safeUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : null;

  return (
    <dialog ref={ref} className="dialog" onClose={close} onClick={(e) => e.target === ref.current && close()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (!t || uploading) return;
          saved.current = true;
          onSave(
            {
              title: t,
              status,
              due_date: dueDate || null,
              reference_url: url.trim() || null,
              notes,
              thumbnail_path: thumbPath,
              ...(status !== item.status ? { position: Date.now() / 1000 } : {}),
            },
            thumbPath !== item.thumbnail_path ? preview : undefined,
          );
        }}
      >
        <div
          className={`thumb-drop ${dragOver ? "over" : ""} ${preview ? "has" : ""}`}
          onClick={() => !uploading && fileInput.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            pick(e.dataTransfer.files[0]);
          }}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="썸네일 미리보기" />
          ) : (
            <span className="muted small">
              {uploading ? "올리는 중…" : "🖼 썸네일 이미지를 끌어다 놓거나 눌러서 고르세요"}
            </span>
          )}
          {uploading && preview && <span className="thumb-busy">올리는 중…</span>}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {thumbPath && (
          <div className="row">
            <button type="button" className="ghost small-btn" disabled={uploading} onClick={() => fileInput.current?.click()}>
              이미지 바꾸기
            </button>
            <button
              type="button"
              className="ghost small-btn"
              disabled={uploading}
              onClick={() => {
                removeThumbnail(supabase, pending.current);
                pending.current = null;
                setThumbPath(null);
                setPreview(undefined);
              }}
            >
              이미지 빼기
            </button>
          </div>
        )}
        {thumbError && <p className="notice error">{thumbError}</p>}

        <label>
          제목
          <input value={title} maxLength={200} required onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="row two">
          <label>
            단계
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            마감일
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label>
          참고 링크
          <input type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        {safeUrl && (
          <a className="small" href={safeUrl} target="_blank" rel="noopener noreferrer">
            링크 열기 ↗
          </a>
        )}
        <label>
          메모
          <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="촬영 아이디어, 대본, 해시태그…" />
        </label>
        <div className="row between">
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (confirm("이 카드를 지울까요?")) {
                saved.current = true;
                removeThumbnail(supabase, pending.current);
                onDelete();
              }
            }}
          >
            삭제
          </button>
          <div className="row">
            <button type="button" className="ghost" onClick={close}>
              취소
            </button>
            <button className="primary" disabled={uploading}>
              저장
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
