"use client";

import { useState } from "react";
import { createUser, deleteUser, updateUser } from "@/lib/api";
import { Button, Card, Field, LoadState, Msg, PageHeader, TextInput, useApiData, useMutation } from "@/components/admin/ui";

type AdminUser = { id: string; name: string; email: string; createdAt?: string };

const UsersPage = () => {
  const { data, error, loading, reload } = useApiData<AdminUser[]>("/api/admin/users");
  const me = useApiData<{ user: AdminUser }>("/api/auth/me");
  const [adding, setAdding] = useState(false);
  const myId = me.data?.user.id;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin users"
        sub="Everyone listed here can sign in and manage bookings and website content."
        action={!adding && <Button onClick={() => setAdding(true)}>+ Add user</Button>}
      />
      {adding && <UserEditor user={{ id: "", name: "", email: "" }} isNew onSaved={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />}
      {!data ? (
        <LoadState error={error} loading={loading} />
      ) : (
        data.map((u) => <UserEditor key={u.id + u.name + u.email} user={u} isMe={u.id === myId} onSaved={reload} />)
      )}
    </div>
  );
};

export default UsersPage;

const UserEditor = ({ user, isNew, isMe, onSaved, onCancel }: { user: AdminUser; isNew?: boolean; isMe?: boolean; onSaved: () => void; onCancel?: () => void }) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const save = useMutation();
  const del = useMutation();
  const joined = user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

  return (
    <Card
      title={
        isNew ? (
          "New admin user"
        ) : (
          <>
            {user.name}
            {isMe && <span className="ml-2 rounded bg-lagoon/15 px-1.5 py-0.5 align-middle font-sans text-[10px] font-bold uppercase tracking-wider text-lagoon">You</span>}
            {joined && <span className="ml-2 font-sans text-sm font-normal text-ink/45">added {joined}</span>}
          </>
        )
      }
      action={
        !isNew && (
          <Button
            variant="danger"
            disabled={isMe || del.pending}
            title={isMe ? "You can't delete your own account" : undefined}
            onClick={() => {
              if (window.confirm(`Delete "${user.name}"? They will be signed out and can no longer log in.`)) del.run(() => deleteUser(user.id), "Deleted.", onSaved);
            }}
          >
            Delete
          </Button>
        )
      }
    >
      <form
        className="grid gap-4 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          const body = { name, email, password };
          save.run(
            () => (isNew ? createUser(body) : updateUser(user.id, body)),
            isNew ? "User added — they can sign in now." : password ? "Saved — password changed." : "Saved.",
            () => {
              setPassword("");
              onSaved();
            },
          );
        }}
      >
        <Field label="Full name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="off" />
        </Field>
        <Field label="Email">
          <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={120} autoComplete="off" />
        </Field>
        <Field label={isNew ? "Password" : "New password"} hint={isNew ? "At least 8 characters." : "Leave empty to keep the current password."}>
          <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={isNew} minLength={8} maxLength={200} autoComplete="new-password" />
        </Field>
        <div className="flex flex-wrap items-center gap-2 md:col-span-3">
          <Button disabled={save.pending}>{save.pending ? "Saving…" : isNew ? "Add user" : "Save"}</Button>
          {isNew && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
          <Msg msg={save.msg ?? del.msg} />
        </div>
      </form>
    </Card>
  );
};
