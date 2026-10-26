import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, useIsAdmin } from "./admin";
import { AXES, QUARTERS, SECTION_LABEL, type AxisEntry, type GalleryItem, type Metric } from "@/lib/prestacao";

export const Route = createFileRoute("/_authenticated/admin/prestacao")({
  head: () => ({
    meta: [
      { title: "Prestação de contas — administração" },
      { name: "description", content: "Painel interno para editar a prestação de contas do mandato." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Prestação de contas — administração" },
      { property: "og:description", content: "Painel interno do mandato." },
    ],
  }),
  component: AdminPrestacao,
});

function AdminPrestacao() {
  const { data: isAdmin, isLoading: loadingRole } = useIsAdmin();
  const [tab, setTab] = useState<"eixos" | "fotos" | "numeros">("eixos");

  if (loadingRole) return <AdminShell>Carregando…</AdminShell>;
  if (!isAdmin)
    return (
      <AdminShell>
        <div className="card-soft p-8">
          <h2 className="text-xl text-[color:var(--olive)]">Sem permissão</h2>
        </div>
      </AdminShell>
    );

  return (
    <AdminShell>
      <div className="flex flex-wrap gap-2">
        {(["eixos", "fotos", "numeros"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
              t === tab ? "bg-[color:var(--olive)] text-white" : "border border-border"
            }`}
          >
            {t === "eixos" ? "Eixos e trimestres" : t === "fotos" ? "Fotos" : "Números"}
          </button>
        ))}
      </div>
      <div className="mt-8">
        {tab === "eixos" && <Eixos />}
        {tab === "fotos" && <Fotos />}
        {tab === "numeros" && <Numeros />}
      </div>
    </AdminShell>
  );
}

function Eixos() {
  const queryClient = useQueryClient();
  const [axis, setAxis] = useState<string>(AXES[0]);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-pc-axis"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pc_axis_entries")
        .select("id, axis, year, quarter, quarter_order, content")
        .order("year", { ascending: false })
        .order("quarter_order");
      if (error) throw error;
      return (data ?? []) as AxisEntry[];
    },
  });

  const list = (data ?? []).filter((e) => e.axis === axis);
  const [novo, setNovo] = useState({ year: new Date().getFullYear(), quarter: QUARTERS[0] as string });

  async function salvar(id: string, content: string) {
    const { error } = await supabase.from("pc_axis_entries").update({ content }).eq("id", id);
    if (error) return toast.error("Não foi possível salvar.");
    toast.success("Trimestre atualizado.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-axis"] });
  }

  async function apagar(id: string) {
    if (!confirm("Apagar este trimestre?")) return;
    const { error } = await supabase.from("pc_axis_entries").delete().eq("id", id);
    if (error) return toast.error("Não foi possível apagar.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-axis"] });
  }

  async function criar() {
    const { error } = await supabase.from("pc_axis_entries").insert({
      axis,
      year: Number(novo.year),
      quarter: novo.quarter,
      quarter_order: QUARTERS.indexOf(novo.quarter as (typeof QUARTERS)[number]) + 1,
      content: "",
    });
    if (error) return toast.error("Esse trimestre já existe ou houve um erro.");
    toast.success("Trimestre criado.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-axis"] });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {AXES.map((a) => (
          <button
            key={a}
            onClick={() => setAxis(a)}
            className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] ${
              a === axis ? "bg-[color:var(--terracotta)] text-white" : "border border-border"
            }`}
          >
            {a}
          </button>
        ))}
      </div>

      <div className="card-soft mt-6 flex flex-wrap items-end gap-3 p-5">
        <label className="text-sm">
          <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ano</span>
          <input
            type="number"
            value={novo.year}
            onChange={(e) => setNovo((v) => ({ ...v, year: Number(e.target.value) }))}
            className="mt-1 w-28 rounded-lg border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Trimestre
          </span>
          <select
            value={novo.quarter}
            onChange={(e) => setNovo((v) => ({ ...v, quarter: e.target.value }))}
            className="mt-1 rounded-lg border border-border bg-background px-3 py-2"
          >
            {QUARTERS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </label>
        <button onClick={criar} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          + Adicionar trimestre
        </button>
      </div>

      {isLoading && <p className="mt-6 text-sm text-muted-foreground">Carregando…</p>}

      <div className="mt-6 space-y-4">
        {list.map((e) => (
          <EntryCard key={e.id} entry={e} onSave={salvar} onDelete={apagar} />
        ))}
        {list.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground">Nenhum trimestre para este eixo ainda.</p>
        )}
      </div>
    </div>
  );
}

function EntryCard({
  entry,
  onSave,
  onDelete,
}: {
  entry: AxisEntry;
  onSave: (id: string, content: string) => void;
  onDelete: (id: string) => void;
}) {
  const [content, setContent] = useState(entry.content);
  return (
    <div className="card-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[color:var(--olive)]">
          {entry.quarter} · {entry.year}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => onSave(entry.id, content)}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Salvar
          </button>
          <button
            onClick={() => onDelete(entry.id)}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium text-[color:var(--wine)]"
          >
            Apagar
          </button>
        </div>
      </div>
      <textarea
        value={content}
        onChange={(ev) => setContent(ev.target.value)}
        rows={10}
        className="mt-4 w-full rounded-xl border border-border bg-background p-4 text-sm leading-relaxed"
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Deixe uma linha em branco entre os blocos. Linhas curtas sem ponto final aparecem como título.
      </p>
    </div>
  );
}

function Fotos() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-pc-gallery"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pc_gallery_items")
        .select("id, section, title, body, image_url, sort_order")
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as GalleryItem[];
    },
  });

  async function salvar(item: GalleryItem) {
    const { error } = await supabase
      .from("pc_gallery_items")
      .update({ title: item.title, body: item.body, image_url: item.image_url, section: item.section })
      .eq("id", item.id);
    if (error) return toast.error("Não foi possível salvar.");
    toast.success("Foto atualizada.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-gallery"] });
  }

  async function apagar(id: string) {
    if (!confirm("Apagar esta foto?")) return;
    const { error } = await supabase.from("pc_gallery_items").delete().eq("id", id);
    if (error) return toast.error("Não foi possível apagar.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-gallery"] });
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-4">
      {(data ?? []).map((g) => (
        <FotoCard key={g.id} item={g} onSave={salvar} onDelete={apagar} />
      ))}
    </div>
  );
}

function FotoCard({
  item,
  onSave,
  onDelete,
}: {
  item: GalleryItem;
  onSave: (item: GalleryItem) => void;
  onDelete: (id: string) => void;
}) {
  const [form, setForm] = useState(item);
  return (
    <div className="card-soft flex flex-wrap gap-5 p-5">
      {form.image_url && <img src={form.image_url} alt="" className="h-28 w-40 rounded-lg object-cover" />}
      <div className="min-w-64 flex-1 space-y-3">
        <select
          value={form.section}
          onChange={(e) => setForm({ ...form, section: e.target.value })}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          {Object.entries(SECTION_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Título"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <textarea
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          rows={3}
          placeholder="Legenda"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          value={form.image_url}
          onChange={(e) => setForm({ ...form, image_url: e.target.value })}
          placeholder="URL da imagem"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
        />
        <div className="flex gap-2">
          <button
            onClick={() => onSave(form)}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Salvar
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium text-[color:var(--wine)]"
          >
            Apagar
          </button>
        </div>
      </div>
    </div>
  );
}

function Numeros() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-pc-metrics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pc_metrics")
        .select("id, label, value, sort_order")
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as Metric[];
    },
  });

  async function salvar(m: Metric) {
    const { error } = await supabase.from("pc_metrics").update({ label: m.label, value: m.value }).eq("id", m.id);
    if (error) return toast.error("Não foi possível salvar.");
    toast.success("Número atualizado.");
    queryClient.invalidateQueries({ queryKey: ["admin-pc-metrics"] });
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-3">
      {(data ?? []).map((m) => (
        <MetricRow key={m.id} metric={m} onSave={salvar} />
      ))}
    </div>
  );
}

function MetricRow({ metric, onSave }: { metric: Metric; onSave: (m: Metric) => void }) {
  const [form, setForm] = useState(metric);
  return (
    <div className="card-soft flex flex-wrap items-center gap-3 p-5">
      <input
        value={form.value}
        onChange={(e) => setForm({ ...form, value: e.target.value })}
        className="w-24 rounded-lg border border-border bg-background px-3 py-2 text-sm"
      />
      <input
        value={form.label}
        onChange={(e) => setForm({ ...form, label: e.target.value })}
        className="min-w-56 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
      />
      <button
        onClick={() => onSave(form)}
        className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Salvar
      </button>
    </div>
  );
}
