"use client";

import { useState } from "react";
import { createRoom, deleteRoom, updateRoom } from "@/lib/api";
import { formatBDT, type RoomType } from "@/lib/rooms";
import { Button, Card, Field, LoadState, Msg, PageHeader, PhotoPreview, TextArea, TextInput, useApiData, useMutation } from "@/components/admin/ui";

const BLANK: RoomType = { id: "", name: "", tagline: "", description: "", basePrice: 5000, capacity: 2, size: "", view: "", amenities: [], roomNumbers: [], photo: "", photo2: "" };

const RoomsPage = () => {
  const { data, error, loading, reload } = useApiData<RoomType[]>("/api/admin/rooms");
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rooms & rates"
        sub="Changes go live on the website as soon as you save."
        action={!adding && <Button onClick={() => setAdding(true)}>+ Add room type</Button>}
      />
      {adding && <RoomEditor room={BLANK} isNew onSaved={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />}
      {!data ? <LoadState error={error} loading={loading} /> : data.map((r) => <RoomEditor key={r.id + JSON.stringify(r)} room={r} onSaved={reload} />)}
    </div>
  );
};

export default RoomsPage;

const RoomEditor = ({ room, isNew, onSaved, onCancel }: { room: RoomType; isNew?: boolean; onSaved: () => void; onCancel?: () => void }) => {
  const [r, setR] = useState(room);
  const [amenities, setAmenities] = useState(room.amenities.join(", "));
  const [numbers, setNumbers] = useState(room.roomNumbers.join(", "));
  const save = useMutation();
  const del = useMutation();
  const set = <K extends keyof RoomType>(k: K, v: RoomType[K]) => setR((s) => ({ ...s, [k]: v }));
  const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const payload = { ...r, amenities: split(amenities), roomNumbers: split(numbers) };

  return (
    <Card
      title={isNew ? "New room type" : <>{room.name} <span className="ml-2 font-sans text-sm font-normal text-ink/45">{room.roomNumbers.length} rooms · from {formatBDT(room.basePrice)}</span></>}
      action={
        !isNew && (
          <Button
            variant="danger"
            disabled={del.pending}
            onClick={() => {
              if (window.confirm(`Delete "${room.name}"? This cannot be undone.`)) del.run(() => deleteRoom(room.id), "Deleted.", onSaved);
            }}
          >
            Delete
          </Button>
        )
      }
    >
      <form
        className="grid gap-4 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.run(
            () => (isNew ? createRoom(payload) : updateRoom(room.id, payload)),
            isNew ? "Room type created — live on the website." : "Saved — live on the website.",
            onSaved,
          );
        }}
      >
        <Field label="Name" className="lg:col-span-2"><TextInput value={r.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Price / night (৳)" hint="Weekend & peak uplifts apply on top"><TextInput type="number" min={1} value={r.basePrice} onChange={(e) => set("basePrice", Number(e.target.value))} required /></Field>
        <Field label="Max guests"><TextInput type="number" min={1} max={20} value={r.capacity} onChange={(e) => set("capacity", Number(e.target.value))} required /></Field>
        {isNew && <Field label="ID (optional)" hint="Used in links; can't change later"><TextInput value={r.id} onChange={(e) => set("id", e.target.value)} placeholder="e.g. family-villa" /></Field>}
        <Field label="Tagline" className={isNew ? "lg:col-span-3" : "lg:col-span-4"}><TextInput value={r.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
        <Field label="Description" className="lg:col-span-4"><TextArea rows={2} value={r.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <Field label="Room numbers" hint="Comma-separated, e.g. 101, 102" className="lg:col-span-2"><TextInput value={numbers} onChange={(e) => setNumbers(e.target.value)} required /></Field>
        <Field label="Size"><TextInput value={r.size} onChange={(e) => set("size", e.target.value)} placeholder="32 m²" /></Field>
        <Field label="View"><TextInput value={r.view} onChange={(e) => set("view", e.target.value)} placeholder="Sea-facing balcony" /></Field>
        <Field label="Amenities" hint="Comma-separated" className="lg:col-span-4"><TextInput value={amenities} onChange={(e) => setAmenities(e.target.value)} /></Field>
        {(["photo", "photo2"] as const).map((k, i) => (
          <div key={k} className="flex items-end gap-3 lg:col-span-2">
            <PhotoPreview src={r[k]} />
            <Field label={i === 0 ? "Main photo" : "Hover photo"} hint="Image URL, /path in public/, or Unsplash photo id" className="flex-1">
              <TextInput value={r[k]} onChange={(e) => set(k, e.target.value)} />
            </Field>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
          <Button disabled={save.pending}>{save.pending ? "Saving…" : isNew ? "Create room type" : "Save changes"}</Button>
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
          <Msg msg={save.msg ?? del.msg} />
        </div>
      </form>
    </Card>
  );
};
