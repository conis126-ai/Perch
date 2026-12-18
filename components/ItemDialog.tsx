"use client";

import { useEffect, useRef, useState } from "react";
import { STATUSES, type Item, type Status } from "@/lib/types";

type Props = {
  item: Item;
  onClose: () => void;
  onSave: (patch: Partial<Item>) => void;
  onDelete: () => void;
};

export default function ItemDialog({ item, onClose, onSave, onDelete }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(item.title);
  const [status, setStatus] = useState<Status>(item.status);
  const [dueDate, setDueDate] = useState(item.due_date ?? "");
  const [url, setUrl] = useState(item.reference_url ?? "");
  const [notes, setNotes] = useState(item.notes);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const safeUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : null;

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (!t) return;
          onSave({
            title: t,
            status,
            due_date: dueDate || null,
            reference_url: url.trim() || null,
            notes,
            ...(status !== item.status ? { position: Date.now() / 1000 } : {}),
          });
        }}
      >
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
          <textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="촬영 아이디어, 대본, 해시태그…" />
        </label>
        <div className="row between">
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (confirm("이 카드를 지울까요?")) onDelete();
            }}
          >
            삭제
          </button>
          <div className="row">
            <button type="button" className="ghost" onClick={onClose}>
              취소
            </button>
            <button className="primary">저장</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
