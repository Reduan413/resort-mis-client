"use client";

import { useState } from "react";
import { createExperience, createFaq, deleteExperience, deleteFaq, saveSettings, updateExperience, updateFaq } from "@/lib/api";
import { monthName, type Experience, type Faq, type Pricing, type SiteSettings } from "@/lib/rooms";
import { Button, Card, Field, LoadState, Msg, PageHeader, PhotoPreview, Select, TextArea, TextInput, useApiData, useMutation } from "@/components/admin/ui";

type FaqItem = Faq & { id: string };

const ContentPage = () => {
  const settings = useApiData<{ site: SiteSettings; pricing: Pricing }>("/api/admin/settings");
  const exps = useApiData<Experience[]>("/api/admin/experiences");
  const faqs = useApiData<FaqItem[]>("/api/admin/faqs");

  return (
    <div className="space-y-6">
      <PageHeader title="Website content" sub="Everything here updates the public website as soon as you save." />
      {settings.data ? <SettingsForm key={JSON.stringify(settings.data)} initial={settings.data} onSaved={settings.reload} /> : <LoadState error={settings.error} loading={settings.loading} />}
      {exps.data ? <Experiences items={exps.data} reload={exps.reload} /> : <LoadState error={exps.error} loading={exps.loading} />}
      {faqs.data ? <Faqs items={faqs.data} reload={faqs.reload} /> : <LoadState error={faqs.error} loading={faqs.loading} />}
    </div>
  );
};

export default ContentPage;

const SITE_FIELDS: { k: keyof SiteSettings; label: string; long?: boolean; photo?: boolean }[] = [
  { k: "resortName", label: "Resort name" },
  { k: "heroEyebrow", label: "Hero small label" },
  { k: "heroTitle", label: "Hero headline" },
  { k: "heroAccent", label: "Hero headline (italic ending)" },
  { k: "heroSubtitle", label: "Hero subtitle", long: true },
  { k: "heroPhoto", label: "Hero photo", photo: true },
  { k: "heroCaption", label: "Hero photo caption" },
  { k: "aboutText", label: "“Our story” text", long: true },
  { k: "checkInTime", label: "Check-in time" },
  { k: "checkOutTime", label: "Check-out time" },
  { k: "phone", label: "Phone" },
  { k: "email", label: "Email" },
  { k: "address", label: "Address", long: true },
];

const SettingsForm = ({ initial, onSaved }: { initial: { site: SiteSettings; pricing: Pricing }; onSaved: () => void }) => {
  const [site, setSite] = useState(initial.site);
  const [pricing, setPricing] = useState(initial.pricing);
  const save = useMutation();
  const setP = <K extends keyof Pricing>(k: K, v: Pricing[K]) => setPricing((p) => ({ ...p, [k]: v }));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.run(() => saveSettings({ site, pricing }), "Saved — live on the website.", onSaved);
      }}
    >
      <Card title="Homepage & contact">
        <div className="grid gap-4 md:grid-cols-2">
          {SITE_FIELDS.map(({ k, label, long, photo }) =>
            photo ? (
              <div key={k} className="flex items-end gap-3 md:col-span-2">
                <PhotoPreview src={site[k]} />
                <Field label={label} hint="Image URL, /path in public/, or Unsplash photo id" className="flex-1">
                  <TextInput value={site[k]} onChange={(e) => setSite({ ...site, [k]: e.target.value })} />
                </Field>
              </div>
            ) : (
              <Field key={k} label={label} className={long ? "md:col-span-2" : ""}>
                {long ? <TextArea rows={3} value={site[k]} onChange={(e) => setSite({ ...site, [k]: e.target.value })} /> : <TextInput value={site[k]} onChange={(e) => setSite({ ...site, [k]: e.target.value })} />}
              </Field>
            ),
          )}
        </div>
      </Card>

      <Card title="Rates & season rules">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Weekend uplift %" hint="Friday & Saturday nights"><TextInput type="number" min={0} max={300} value={pricing.weekendPct} onChange={(e) => setP("weekendPct", Number(e.target.value))} /></Field>
          <Field label="Peak uplift %" hint="Replaces weekend uplift"><TextInput type="number" min={0} max={300} value={pricing.peakPct} onChange={(e) => setP("peakPct", Number(e.target.value))} /></Field>
          <Field label="Peak from (MM-DD)"><TextInput value={pricing.peakStart} pattern="\d{2}-\d{2}" onChange={(e) => setP("peakStart", e.target.value)} /></Field>
          <Field label="Peak to (MM-DD)"><TextInput value={pricing.peakEnd} pattern="\d{2}-\d{2}" onChange={(e) => setP("peakEnd", e.target.value)} /></Field>
          <Field label="Online advance %" hint="Taken for bKash / Nagad / card"><TextInput type="number" min={0} max={100} value={pricing.depositPct} onChange={(e) => setP("depositPct", Number(e.target.value))} /></Field>
          <Field label="Season opens">
            <Select value={pricing.seasonStartMonth} onChange={(e) => setP("seasonStartMonth", Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i + 1)}</option>)}
            </Select>
          </Field>
          <Field label="Season closes" hint="Bookings outside are refused">
            <Select value={pricing.seasonEndMonth} onChange={(e) => setP("seasonEndMonth", Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i + 1)}</option>)}
            </Select>
          </Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button disabled={save.pending}>{save.pending ? "Saving…" : "Save homepage, contact & rates"}</Button>
        <Msg msg={save.msg} />
      </div>
    </form>
  );
};

const Experiences = ({ items, reload }: { items: Experience[]; reload: () => void }) => {
  const [adding, setAdding] = useState(false);
  return (
    <Card title="Experiences" action={!adding && <Button variant="ghost" onClick={() => setAdding(true)}>+ Add experience</Button>}>
      <div className="space-y-4">
        {adding && <ExperienceRow item={{ id: "", title: "", text: "", tag: "", photo: "" }} isNew onDone={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />}
        {items.map((x) => <ExperienceRow key={x.id + JSON.stringify(x)} item={x} onDone={reload} />)}
      </div>
    </Card>
  );
};

const ExperienceRow = ({ item, isNew, onDone, onCancel }: { item: Experience; isNew?: boolean; onDone: () => void; onCancel?: () => void }) => {
  const [x, setX] = useState(item);
  const save = useMutation();
  const del = useMutation();
  return (
    <form
      className="grid gap-3 rounded-xl border border-ink/10 p-4 md:grid-cols-[auto_1fr_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        save.run(() => (isNew ? createExperience(x) : updateExperience(item.id, x)), "Saved.", onDone);
      }}
    >
      <PhotoPreview src={x.photo} />
      <div className="grid gap-3">
        <Field label="Title"><TextInput value={x.title} onChange={(e) => setX({ ...x, title: e.target.value })} required /></Field>
        <Field label="Tag (duration · price)"><TextInput value={x.tag} onChange={(e) => setX({ ...x, tag: e.target.value })} /></Field>
      </div>
      <div className="grid gap-3">
        <Field label="Description"><TextArea rows={2} value={x.text} onChange={(e) => setX({ ...x, text: e.target.value })} /></Field>
        <Field label="Photo"><TextInput value={x.photo} onChange={(e) => setX({ ...x, photo: e.target.value })} placeholder="URL or Unsplash id" /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:col-span-3">
        <Button disabled={save.pending}>{isNew ? "Add" : "Save"}</Button>
        {isNew ? (
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        ) : (
          <Button type="button" variant="danger" disabled={del.pending} onClick={() => window.confirm(`Delete "${item.title}"?`) && del.run(() => deleteExperience(item.id), "Deleted.", onDone)}>Delete</Button>
        )}
        <Msg msg={save.msg ?? del.msg} />
      </div>
    </form>
  );
};

const Faqs = ({ items, reload }: { items: FaqItem[]; reload: () => void }) => {
  const [adding, setAdding] = useState(false);
  return (
    <Card title="FAQs" action={!adding && <Button variant="ghost" onClick={() => setAdding(true)}>+ Add question</Button>}>
      <div className="space-y-4">
        {adding && <FaqRow item={{ id: "", q: "", a: "" }} isNew onDone={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />}
        {items.map((f) => <FaqRow key={f.id + f.q + f.a} item={f} onDone={reload} />)}
      </div>
    </Card>
  );
};

const FaqRow = ({ item, isNew, onDone, onCancel }: { item: FaqItem; isNew?: boolean; onDone: () => void; onCancel?: () => void }) => {
  const [f, setF] = useState(item);
  const save = useMutation();
  const del = useMutation();
  return (
    <form
      className="grid gap-3 rounded-xl border border-ink/10 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.run(() => (isNew ? createFaq(f) : updateFaq(item.id, f)), "Saved.", onDone);
      }}
    >
      <Field label="Question"><TextInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} required /></Field>
      <Field label="Answer"><TextArea rows={2} value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} required /></Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={save.pending}>{isNew ? "Add" : "Save"}</Button>
        {isNew ? (
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        ) : (
          <Button type="button" variant="danger" disabled={del.pending} onClick={() => window.confirm("Delete this question?") && del.run(() => deleteFaq(item.id), "Deleted.", onDone)}>Delete</Button>
        )}
        <Msg msg={save.msg ?? del.msg} />
      </div>
    </form>
  );
};
