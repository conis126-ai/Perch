"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { STATUSES, type Item, type Status } from "@/lib/types";
import ItemDialog from "./ItemDialog";

export default function Board({ session }: { session: Session }) {
  const supabase = getSupabase()!;
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Item | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<Status | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("content_items")
      .select("*")
      .order("position", { ascending: true });
    if (error) setError("카드를 불러오지 못했어요.");
    else setItems(data as Item[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const byStatus = useMemo(() => {
    const map: Record<Status, Item[]> = { idea: [], producing: [], editing: [], published: [] };
    for (const it of items) map[it.status].push(it);
    return map;
  }, [items]);

  async function addItem(status: Status, title: string) {
    const { data, error } = await supabase
      .from("content_items")
      .insert({ title, status, position: Date.now() / 1000 })
      .select()
      .single();
    if (error) return setError("카드를 추가하지 못했어요.");
    setItems((prev) => [...prev, data as Item]);
  }

  async function updateItem(id: string, patch: Partial<Item>) {
    const before = items;
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    const { error } = await supabase.from("content_items").update(patch).eq("id", id);
    if (error) {
      setItems(before);
      setError("변경 내용을 저장하지 못했어요.");
    }
  }

  async function deleteItem(id: string) {
    const before = items;
    setItems((prev) => prev.filter((it) => it.id !== id));
    const { error } = await supabase.from("content_items").delete().eq("id", id);
    if (error) {
      setItems(before);
      setError("카드를 지우지 못했어요.");
    }
  }

  function drop(status: Status) {
    setOverColumn(null);
    if (!dragId) return;
    const item = items.find((it) => it.id === dragId);
    setDragId(null);
    if (!item || item.status === status) return;
    updateItem(item.id, { status, position: Date.now() / 1000 });
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>Perch</h1>
        <div className="topbar-right">
          <span className="muted small">{session.user.email}</span>
          <button className="ghost" onClick={() => supabase.auth.signOut()}>
            로그아웃
          </button>
        </div>
      </header>

      {error && (
        <p className="notice error banner" onClick={() => setError(null)}>
          {error} <span className="muted small">(눌러서 닫기)</span>
        </p>
      )}

      {loading ? (
        <p className="muted pad">불러오는 중…</p>
      ) : (
        <div className="board">
          {STATUSES.map((col) => (
            <section
              key={col.id}
              className={`column ${overColumn === col.id ? "over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOverColumn(col.id);
              }}
              onDragLeave={() => setOverColumn(null)}
              onDrop={() => drop(col.id)}
            >
              <header className="column-head">
                <h2>{col.label}</h2>
                <span className="count">{byStatus[col.id].length}</span>
              </header>
              <p className="muted small hint">{col.hint}</p>

              <ul className="cards">
                {byStatus[col.id].map((it) => (
                  <li
                    key={it.id}
                    className={`card ${dragId === it.id ? "dragging" : ""}`}
                    draggable
                    onDragStart={() => setDragId(it.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverColumn(null);
                    }}
                    onClick={() => setEditing(it)}
                  >
                    <p className="card-title">{it.title}</p>
                    {it.notes && <p className="card-notes">{it.notes}</p>}
                    <div className="card-meta">
                      {it.due_date && <DueBadge date={it.due_date} done={it.status === "published"} />}
                      {it.reference_url && <span className="tag">🔗 참고 링크</span>}
                    </div>
                  </li>
                ))}
              </ul>

              <QuickAdd onAdd={(title) => addItem(col.id, title)} />
            </section>
          ))}
        </div>
      )}

      {editing && (
        <ItemDialog
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            updateItem(editing.id, patch);
            setEditing(null);
          }}
          onDelete={() => {
            deleteItem(editing.id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function QuickAdd({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  if (!open)
    return (
      <button className="add" onClick={() => setOpen(true)}>
        + 카드 추가
      </button>
    );

  return (
    <form
      className="quick-add"
      onSubmit={(e) => {
        e.preventDefault();
        const t = title.trim();
        if (t) onAdd(t);
        setTitle("");
      }}
    >
      <input
        autoFocus
        placeholder="제목을 입력하고 Enter"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      />
      <div className="row">
        <button className="primary small-btn">추가</button>
        <button type="button" className="ghost small-btn" onClick={() => setOpen(false)}>
          닫기
        </button>
      </div>
    </form>
  );
}

function DueBadge({ date, done }: { date: string; done: boolean }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(date + "T00:00:00");
  const days = Math.round((due.getTime() - today.getTime()) / 86400000);
  const label = days === 0 ? "오늘 마감" : days > 0 ? `D-${days}` : `${-days}일 지남`;
  const tone = done ? "" : days < 0 ? "late" : days <= 2 ? "soon" : "";
  return <span className={`tag ${tone}`}>📅 {label}</span>;
}
