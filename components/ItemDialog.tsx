"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { removeImages, signThumbnails, uploadThumbnail } from "@/lib/thumbnails";
import { MAX_IMAGES, STATUSES, type Item, type ItemImage, type Status } from "@/lib/types";

type Props = {
  item: Item;
  userId: string;
  /** 보드가 이미 받아 둔 이미지 임시 주소 */
  knownUrls: Record<string, string>;
  /** 이미지는 바로 저장돼요. 바뀐 내용을 보드에 알려 줘요. */
  onImagesChange: (patch: Pick<Item, "images" | "thumbnail_path">, urls: Record<string, string>) => void;
  onClose: () => void;
  onSave: (patch: Partial<Item>) => void;
  onDelete: () => void;
};

export default function ItemDialog({ item, userId, knownUrls, onImagesChange, onClose, onSave, onDelete }: Props) {
  const supabase = getSupabase()!;
  const ref = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(item.title);
  const [status, setStatus] = useState<Status>(item.status);
  const [dueDate, setDueDate] = useState(item.due_date ?? "");
  const [url, setUrl] = useState(item.reference_url ?? "");
  const [notes, setNotes] = useState(item.notes);

  const [images, setImages] = useState<ItemImage[]>(item.images);
  const [cover, setCover] = useState<string | null>(item.thumbnail_path);
  const [urls, setUrls] = useState<Record<string, string>>(knownUrls);
  const [uploading, setUploading] = useState(0);
  const [imgError, setImgError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
    const missing = item.images.map((im) => im.path).filter((p) => !knownUrls[p]);
    if (missing.length) signThumbnails(supabase, missing).then((m) => setUrls((prev) => ({ ...prev, ...m })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveCover(path: string | null) {
    const { error } = await supabase.from("content_items").update({ thumbnail_path: path }).eq("id", item.id);
    if (error) throw new Error("대표 이미지를 바꾸지 못했어요.");
  }

  async function addFiles(list: FileList | File[] | null | undefined) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;
    setImgError(null);
    const room = MAX_IMAGES - images.length;
    if (room <= 0) return setImgError(`이미지는 카드 하나에 ${MAX_IMAGES}장까지 넣을 수 있어요.`);
    const picked = files.slice(0, room);
    setUploading((n) => n + picked.length);

    const added: ItemImage[] = [];
    const newUrls: Record<string, string> = {};
    const errors: string[] = [];
    await Promise.all(
      picked.map(async (file, i) => {
        try {
          const path = await uploadThumbnail(supabase, userId, file);
          const { data, error } = await supabase
            .from("content_images")
            .insert({ item_id: item.id, path, position: Date.now() / 1000 + i / 1000 })
            .select("id, path, position")
            .single();
          if (error) {
            await removeImages(supabase, [path]);
            throw new Error("이미지를 저장하지 못했어요.");
          }
          added.push(data as ItemImage);
          newUrls[path] = URL.createObjectURL(file);
        } catch (e) {
          errors.push((e as Error).message);
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );

    added.sort((a, b) => a.position - b.position);
    const nextImages = [...images, ...added];
    let nextCover = cover;
    if (!cover && added.length) {
      nextCover = added[0].path;
      try {
        await saveCover(nextCover);
      } catch (e) {
        nextCover = cover;
        errors.push((e as Error).message);
      }
    }
    setImages(nextImages);
    setCover(nextCover);
    setUrls((prev) => ({ ...prev, ...newUrls }));
    onImagesChange({ images: nextImages, thumbnail_path: nextCover }, newUrls);
    if (files.length > picked.length) errors.push(`${MAX_IMAGES}장을 넘는 ${files.length - picked.length}장은 빼고 올렸어요.`);
    if (errors.length) setImgError([...new Set(errors)].join(" "));
  }

  async function removeImage(img: ItemImage) {
    setImgError(null);
    const { error } = await supabase.from("content_images").delete().eq("id", img.id);
    if (error) return setImgError("이미지를 지우지 못했어요.");
    await removeImages(supabase, [img.path]);
    const nextImages = images.filter((im) => im.id !== img.id);
    let nextCover = cover;
    if (cover === img.path) {
      nextCover = nextImages[0]?.path ?? null;
      try {
        await saveCover(nextCover);
      } catch (e) {
        setImgError((e as Error).message);
      }
    }
    setImages(nextImages);
    setCover(nextCover);
    onImagesChange({ images: nextImages, thumbnail_path: nextCover }, {});
  }

  async function makeCover(path: string) {
    setImgError(null);
    try {
      await saveCover(path);
      setCover(path);
      onImagesChange({ images, thumbnail_path: path }, {});
    } catch (e) {
      setImgError((e as Error).message);
    }
  }

  const safeUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
  const coverUrl = cover ? urls[cover] : undefined;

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
        <div
          className={`thumb-drop ${dragOver ? "over" : ""} ${coverUrl ? "has" : ""}`}
          onClick={() => !coverUrl && fileInput.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="대표 이미지" />
          ) : (
            <span className="muted small">
              {uploading ? "올리는 중…" : "🖼 이미지를 끌어다 놓거나 눌러서 고르세요 (여러 장 가능)"}
            </span>
          )}
          {uploading > 0 && coverUrl && <span className="thumb-busy">{uploading}장 올리는 중…</span>}
        </div>

        {(images.length > 0 || uploading > 0) && (
          <div className="gallery">
            <div className="gallery-head">
              <span className="small muted">
                이미지 {images.length}/{MAX_IMAGES} · ★ 대표 이미지는 카드 겉에 보여요 · 바로 저장돼요
              </span>
            </div>
            <ul className="gallery-grid">
              {images.map((im) => (
                <li key={im.id} className={`tile ${im.path === cover ? "cover" : ""}`}>
                  {urls[im.path] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urls[im.path]} alt="" />
                  )}
                  <button
                    type="button"
                    className="tile-btn star"
                    title={im.path === cover ? "대표 이미지" : "대표 이미지로 쓰기"}
                    aria-label="대표 이미지로 쓰기"
                    onClick={() => im.path !== cover && makeCover(im.path)}
                  >
                    {im.path === cover ? "★" : "☆"}
                  </button>
                  <button
                    type="button"
                    className="tile-btn remove"
                    title="이미지 지우기"
                    aria-label="이미지 지우기"
                    onClick={() => confirm("이 이미지를 지울까요?") && removeImage(im)}
                  >
                    ✕
                  </button>
                </li>
              ))}
              {Array.from({ length: uploading }).map((_, i) => (
                <li key={`up-${i}`} className="tile loading">
                  <span className="small muted">올리는 중…</span>
                </li>
              ))}
              {images.length + uploading < MAX_IMAGES && (
                <li>
                  <button type="button" className="tile add-tile" onClick={() => fileInput.current?.click()}>
                    + 추가
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {imgError && <p className="notice error">{imgError}</p>}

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
              if (confirm(images.length ? `이 카드와 이미지 ${images.length}장을 지울까요?` : "이 카드를 지울까요?")) onDelete();
            }}
          >
            삭제
          </button>
          <div className="row">
            <button type="button" className="ghost" onClick={onClose}>
              닫기
            </button>
            <button className="primary" disabled={uploading > 0}>
              저장
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
