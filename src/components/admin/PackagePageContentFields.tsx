"use client";

import { PackageFeaturesField } from "@/components/admin/PackageFeaturesField";
import { splitPipeList } from "@/lib/pipe-list";
import {
  blankFaq,
  blankStop,
  parseFaq,
  parseStops,
  serializeFaq,
  serializeStops,
  type PackageFaqDraft,
  type PackageStopDraft,
} from "@/lib/tours/package-page-content";

export function PackagePageContentFields({
  stopsJson,
  excludesEn,
  faqJson,
  disabled,
  onChange,
}: {
  stopsJson: string;
  excludesEn: string;
  faqJson: string;
  disabled?: boolean;
  onChange: (patch: {
    stops_json?: string;
    excludes_en?: string;
    excludes_id?: string;
    faq_json?: string;
  }) => void;
}) {
  const stops = parseStops(stopsJson);
  const shownStops = stops.length > 0 ? stops : [blankStop()];
  const faq = parseFaq(faqJson);
  const shownFaq = faq.length > 0 ? faq : [blankFaq()];

  function writeStops(next: PackageStopDraft[]) {
    onChange({ stops_json: serializeStops(next.length > 0 ? next : [blankStop()]) });
  }

  function writeFaq(next: PackageFaqDraft[]) {
    onChange({ faq_json: serializeFaq(next.length > 0 ? next : [blankFaq()]) });
  }

  return (
    <div className="mt-6 space-y-8 border-t border-stone-200/80 pt-6">
      <div>
        <h3 className="font-sans text-xs font-semibold tracking-wide text-charcoal uppercase">Itinerary *</h3>
        <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
          Urutan kunjungan di halaman tur. Judul dan penjelasan wajib. Lokasi peta opsional, dipakai tab Map.
        </p>
        <ol className="mt-4 space-y-4">
          {shownStops.map((stop, index) => (
            <li key={index} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-display text-lg text-charcoal">{index + 1}</p>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => writeStops(shownStops.filter((_, i) => i !== index))}
                  className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs text-red-800 hover:bg-red-50 disabled:opacity-40"
                >
                  Hapus
                </button>
              </div>
              <div className="grid gap-3">
                <label className="block text-sm">
                  <span className="text-xs text-charcoal/55">Judul *</span>
                  <input
                    className="input-admin mt-1 w-full"
                    value={stop.title_en}
                    disabled={disabled}
                    onChange={(e) => {
                      const next = [...shownStops];
                      next[index] = { ...stop, title_en: e.target.value, title_id: e.target.value };
                      writeStops(next);
                    }}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-xs text-charcoal/55">Penjelasan *</span>
                  <textarea
                    className="input-admin mt-1 w-full resize-y"
                    rows={2}
                    value={stop.body_en}
                    disabled={disabled}
                    onChange={(e) => {
                      const next = [...shownStops];
                      next[index] = { ...stop, body_en: e.target.value, body_id: e.target.value };
                      writeStops(next);
                    }}
                  />
                </label>
                <label className="block text-sm sm:col-span-2">
                  <span className="text-xs text-charcoal/55">Lokasi di peta</span>
                  <input
                    className="input-admin mt-1 w-full"
                    value={stop.map_query}
                    disabled={disabled}
                    placeholder="Monas Jakarta"
                    onChange={(e) => {
                      const next = [...shownStops];
                      next[index] = { ...stop, map_query: e.target.value };
                      writeStops(next);
                    }}
                  />
                </label>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={disabled}
          onClick={() => writeStops([...shownStops, blankStop()])}
          className="mt-3 rounded-md border border-stone-300 px-3 py-2 text-xs font-medium text-charcoal hover:bg-stone-50 disabled:opacity-40"
        >
          + Tambah perhentian
        </button>
      </div>

      <PackageFeaturesField
        items={splitPipeList(excludesEn)}
        disabled={disabled}
        label="Tidak termasuk *"
        hint="Satu poin per baris."
        placeholder="Pengeluaran pribadi"
        onChange={(items) => {
          const joined = items.join("|");
          onChange({ excludes_en: joined, excludes_id: joined });
        }}
      />

      <div>
        <h3 className="font-sans text-xs font-semibold tracking-wide text-charcoal uppercase">
          Frequently asked questions
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-charcoal/50">
          Opsional. Kalau dikosongkan, halaman paket menampilkan 3 pertanyaan bawaan: tur privat, kunjungan studio, dan jemput hotel.
        </p>
        <div className="mt-4 space-y-4">
          {shownFaq.map((item, index) => (
            <div key={index} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-display text-lg text-charcoal">{index + 1}</p>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => writeFaq(shownFaq.filter((_, i) => i !== index))}
                  className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs text-red-800 hover:bg-red-50 disabled:opacity-40"
                >
                  Hapus
                </button>
              </div>
              <div className="grid gap-3">
                <label className="block text-sm">
                  <span className="text-xs text-charcoal/55">Pertanyaan *</span>
                  <input
                    className="input-admin mt-1 w-full"
                    value={item.q_en}
                    disabled={disabled}
                    onChange={(e) => {
                      const next = [...shownFaq];
                      next[index] = { ...item, q_en: e.target.value, q_id: e.target.value };
                      writeFaq(next);
                    }}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-xs text-charcoal/55">Jawaban *</span>
                  <textarea
                    className="input-admin mt-1 w-full resize-y"
                    rows={2}
                    value={item.a_en}
                    disabled={disabled}
                    onChange={(e) => {
                      const next = [...shownFaq];
                      next[index] = { ...item, a_en: e.target.value, a_id: e.target.value };
                      writeFaq(next);
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => writeFaq([...shownFaq, blankFaq()])}
          className="mt-3 rounded-md border border-stone-300 px-3 py-2 text-xs font-medium text-charcoal hover:bg-stone-50 disabled:opacity-40"
        >
          + Tambah pertanyaan
        </button>
      </div>
    </div>
  );
}
