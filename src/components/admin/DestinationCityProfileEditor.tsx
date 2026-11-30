"use client";

import type {
  CityProfileFact,
  CityWeatherSeasonTip,
  DestinationCityProfile,
} from "@/lib/destinations/city-profile-types";
import { stringifyProfileJson } from "@/lib/destinations/profile-json";

type Props = {
  profileEn: DestinationCityProfile;
  profileId: DestinationCityProfile;
  onChangeEn: (json: string) => void;
  onChangeId: (json: string) => void;
  busy: boolean;
  slug: string;
  cityNameEn: string;
  cityNameId: string;
  introEn: string;
  introId: string;
  heroImage: string;
  onMessage: (msg: string | null) => void;
  onSetBusy: (v: boolean) => void;
};

function linesToJson(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function Section({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="rounded-lg border border-stone-200 bg-white/80">
      <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold tracking-wide text-charcoal/70 uppercase">
        {title}
      </summary>
      <div className="space-y-3 border-t border-stone-100 px-4 py-3">{children}</div>
    </details>
  );
}

function labelClass() {
  return "text-xs text-charcoal/55";
}

function inputClass() {
  return "input-admin mt-1 w-full text-sm";
}

function patchEn(
  profile: DestinationCityProfile,
  patch: Partial<DestinationCityProfile>,
): DestinationCityProfile {
  return { ...profile, ...patch };
}

const WEATHER_TIP_IDS = ["dry", "wet", "year"] as const;

function emptyFact(): CityProfileFact {
  return { label: "", value: "", hint: "" };
}

function emptyWeatherTip(id: string): CityWeatherSeasonTip {
  return { id, title: "", body: "", pack: [] };
}

function normalizeWeatherTips(tips: CityWeatherSeasonTip[] | undefined): CityWeatherSeasonTip[] {
  const byId = new Map((tips ?? []).map((t) => [t.id, t]));
  return WEATHER_TIP_IDS.map((id) => byId.get(id) ?? emptyWeatherTip(id));
}

function FactsEditor({
  facts,
  onChange,
  locale,
}: {
  facts: CityProfileFact[];
  onChange: (facts: CityProfileFact[]) => void;
  locale: "EN" | "ID";
}) {
  const list = facts.length ? facts : [emptyFact()];

  function updateAt(index: number, patch: Partial<CityProfileFact>) {
    const next = list.map((f, i) => (i === index ? { ...f, ...patch } : f));
    onChange(next);
  }

  function addFact() {
    onChange([...list, emptyFact()]);
  }

  function removeAt(index: number) {
    const next = list.filter((_, i) => i !== index);
    onChange(next.length ? next : [emptyFact()]);
  }

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-charcoal/50">
        Tampil di kartu «{locale === "EN" ? "city at a glance" : "kota sekilas"}». Label = judul kecil, value = angka/teks
        utama, hint = keterangan opsional.
      </p>
      {list.map((f, index) => (
        <div key={index} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Fakta {index + 1}</span>
            <button
              type="button"
              className="text-[10px] font-semibold text-charcoal/45 hover:text-red-700"
              onClick={() => removeAt(index)}
            >
              Hapus
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="block sm:col-span-1">
              <span className={labelClass()}>Label</span>
              <input
                className={inputClass()}
                value={f.label}
                onChange={(e) => updateAt(index, { label: e.target.value })}
                placeholder="Population"
              />
            </label>
            <label className="block sm:col-span-1">
              <span className={labelClass()}>Value</span>
              <input
                className={inputClass()}
                value={f.value}
                onChange={(e) => updateAt(index, { value: e.target.value })}
                placeholder="12.5M+"
              />
            </label>
            <label className="block sm:col-span-1">
              <span className={labelClass()}>Hint (opsional)</span>
              <input
                className={inputClass()}
                value={f.hint ?? ""}
                onChange={(e) => updateAt(index, { hint: e.target.value })}
                placeholder="Greater metro area"
              />
            </label>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addFact}
        className="rounded-md border border-dashed border-stone-300 px-3 py-1.5 text-xs font-semibold text-charcoal/60 hover:border-gold/50 hover:text-charcoal"
      >
        + Tambah fakta
      </button>
    </div>
  );
}

function WeatherTipsEditor({
  tips,
  onChange,
  locale,
}: {
  tips: CityWeatherSeasonTip[] | undefined;
  onChange: (tips: CityWeatherSeasonTip[]) => void;
  locale: "EN" | "ID";
}) {
  const list = normalizeWeatherTips(tips);

  const idLabel: Record<string, string> =
    locale === "EN"
      ? { dry: "Dry season", wet: "Rainy season", year: "Any time" }
      : { dry: "Musim kemarau", wet: "Musim hujan", year: "Kapan saja" };

  function updateTip(id: string, patch: Partial<CityWeatherSeasonTip>) {
    onChange(list.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-charcoal/50">
        Muncul di section cuaca & persiapan di halaman destinasi. Daftar «bawaan» satu item per baris.
      </p>
      {list.map((tip) => (
        <div key={tip.id} className="rounded-md border border-stone-200/90 bg-parchment/30 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-gold">
            {idLabel[tip.id] ?? tip.id}{" "}
            <span className="font-mono font-normal text-charcoal/40">({tip.id})</span>
          </p>
          <label className="mt-2 block">
            <span className={labelClass()}>Judul</span>
            <input
              className={inputClass()}
              value={tip.title}
              onChange={(e) => updateTip(tip.id, { title: e.target.value })}
            />
          </label>
          <label className="mt-2 block">
            <span className={labelClass()}>Deskripsi</span>
            <textarea
              className={`${inputClass()} resize-y`}
              rows={2}
              value={tip.body}
              onChange={(e) => updateTip(tip.id, { body: e.target.value })}
            />
          </label>
          <label className="mt-2 block">
            <span className={labelClass()}>Bawaan / pack list</span>
            <textarea
              className={`${inputClass()} resize-y font-mono text-xs`}
              rows={4}
              value={tip.pack.join("\n")}
              onChange={(e) =>
                updateTip(tip.id, {
                  pack: linesToJson(e.target.value),
                })
              }
              placeholder="Sunscreen&#10;Light umbrella"
            />
          </label>
        </div>
      ))}
    </div>
  );
}

function syncGeo(
  profileEn: DestinationCityProfile,
  profileId: DestinationCityProfile,
  patch: Partial<Pick<DestinationCityProfile, "latitude" | "longitude" | "timezone" | "mapsQuery">>,
) {
  return {
    en: patchEn(profileEn, patch),
    id: patchEn(profileId, patch),
  };
}

export function DestinationCityProfileEditor({
  profileEn,
  profileId,
  onChangeEn,
  onChangeId,
  busy,
  slug,
  cityNameEn,
  cityNameId,
  introEn,
  introId,
  heroImage,
  onMessage,
  onSetBusy,
}: Props) {
  function emit(en: DestinationCityProfile, id: DestinationCityProfile) {
    onChangeEn(stringifyProfileJson(en));
    onChangeId(stringifyProfileJson(id));
  }

  function setEn(patch: Partial<DestinationCityProfile>) {
    emit(patchEn(profileEn, patch), profileId);
  }

  function setId(patch: Partial<DestinationCityProfile>) {
    emit(profileEn, patchEn(profileId, patch));
  }

  async function enrichFromGoogle() {
    if (!slug.trim() || !cityNameEn.trim()) {
      onMessage("Isi nama kota (EN) dan slug dulu.");
      return;
    }
  if (!confirm("Isi ulang profil EN & ID dari Google + template? Data profil saat ini akan ditimpa.")) {
      return;
    }
    onSetBusy(true);
    onMessage(null);
    try {
      const res = await fetch("/api/admin/destinations/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          cityNameEn,
          cityNameId: cityNameId || cityNameEn,
          introEn,
          introId: introId || introEn,
          heroImage,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profileEn?: DestinationCityProfile;
        profileId?: DestinationCityProfile;
        warnings?: string[];
      };
      if (!res.ok || !data.profileEn || !data.profileId) {
        onMessage(data.error ?? "Gagal mengisi dari Google.");
        return;
      }
      emit(data.profileEn, data.profileId);
      const warn = data.warnings?.length ? ` Catatan: ${data.warnings.join(" ")}` : "";
      onMessage(`Profil diisi otomatis.${warn}`);
    } catch {
      onMessage("Gagal menghubungi server.");
    } finally {
      onSetBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void enrichFromGoogle()}
          className="rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-semibold text-charcoal transition hover:bg-gold/20 disabled:opacity-50"
        >
          Isi dari Google + template
        </button>
        <p className="text-[11px] leading-relaxed text-charcoal/50">
          Landmark & galeri dari Google Places (butuh <code className="text-[10px]">GOOGLE_MAPS_API_KEY</code>). Cuaca/jam live
          di situs. Transport & persiapan dari template Indonesia—bisa diedit di bawah.
        </p>
      </div>

      <Section title="Hero & kota sekilas (EN)" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul hero</span>
          <input className={inputClass()} value={profileEn.heroTitle} onChange={(e) => setEn({ heroTitle: e.target.value })} />
        </label>
        <label className="block">
          <span className={labelClass()}>Intro hero</span>
          <textarea
            className={`${inputClass()} resize-y`}
            rows={3}
            value={profileEn.heroIntro}
            onChange={(e) => setEn({ heroIntro: e.target.value })}
          />
        </label>
        <label className="block">
          <span className={labelClass()}>Intro profil</span>
          <textarea
            className={`${inputClass()} resize-y`}
            rows={2}
            value={profileEn.profileIntro}
            onChange={(e) => setEn({ profileIntro: e.target.value })}
          />
        </label>
        <label className="block">
          <span className={labelClass()}>Latitude / longitude / timezone</span>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            <input
              className={inputClass()}
              type="number"
              step="any"
              value={profileEn.latitude}
              onChange={(e) => {
                const latitude = Number(e.target.value);
                const { en, id } = syncGeo(profileEn, profileId, { latitude });
                emit(en, id);
              }}
            />
            <input
              className={inputClass()}
              type="number"
              step="any"
              value={profileEn.longitude}
              onChange={(e) => {
                const longitude = Number(e.target.value);
                const { en, id } = syncGeo(profileEn, profileId, { longitude });
                emit(en, id);
              }}
            />
            <input
              className={inputClass()}
              value={profileEn.timezone ?? ""}
              onChange={(e) => {
                const timezone = e.target.value;
                const { en, id } = syncGeo(profileEn, profileId, { timezone });
                emit(en, id);
              }}
              placeholder="Asia/Jakarta"
            />
          </div>
        </label>
      </Section>

      <Section title="Hero & kota sekilas (ID)">
        <label className="block">
          <span className={labelClass()}>Judul hero</span>
          <input className={inputClass()} value={profileId.heroTitle} onChange={(e) => setId({ heroTitle: e.target.value })} />
        </label>
        <label className="block">
          <span className={labelClass()}>Intro hero</span>
          <textarea
            className={`${inputClass()} resize-y`}
            rows={3}
            value={profileId.heroIntro}
            onChange={(e) => setId({ heroIntro: e.target.value })}
          />
        </label>
      </Section>

      <Section title="Fakta kota (EN) — kota sekilas" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section profil</span>
          <input
            className={inputClass()}
            value={profileEn.profileTitle}
            onChange={(e) => setEn({ profileTitle: e.target.value })}
          />
        </label>
        <FactsEditor
          facts={profileEn.facts}
          onChange={(facts) =>
            setEn({
              facts: facts.filter((f) => f.label.trim() || f.value.trim() || (f.hint?.trim() ?? "")),
            })
          }
          locale="EN"
        />
      </Section>

      <Section title="Fakta kota (ID)">
        <label className="block">
          <span className={labelClass()}>Judul section profil</span>
          <input
            className={inputClass()}
            value={profileId.profileTitle}
            onChange={(e) => setId({ profileTitle: e.target.value })}
          />
        </label>
        <label className="block">
          <span className={labelClass()}>Intro profil</span>
          <textarea
            className={`${inputClass()} resize-y`}
            rows={2}
            value={profileId.profileIntro}
            onChange={(e) => setId({ profileIntro: e.target.value })}
          />
        </label>
        <FactsEditor
          facts={profileId.facts}
          onChange={(facts) =>
            setId({
              facts: facts.filter((f) => f.label.trim() || f.value.trim() || (f.hint?.trim() ?? "")),
            })
          }
          locale="ID"
        />
      </Section>

      <Section title="Persiapan cuaca & musim (EN)" defaultOpen>
        <WeatherTipsEditor
          tips={profileEn.weatherSeasonTips}
          onChange={(weatherSeasonTips) => setEn({ weatherSeasonTips })}
          locale="EN"
        />
      </Section>

      <Section title="Persiapan cuaca & musim (ID)">
        <WeatherTipsEditor
          tips={profileId.weatherSeasonTips}
          onChange={(weatherSeasonTips) => setId({ weatherSeasonTips })}
          locale="ID"
        />
      </Section>

      <Section title="Transportasi (EN)">
        <textarea
          className={`${inputClass()} resize-y font-mono text-xs`}
          rows={8}
          value={profileEn.transportModes.map((m) => `${m.title} | ${m.body}`).join("\n")}
          onChange={(e) => {
            const modes = e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const [title, ...rest] = line.split("|");
                return { title: title?.trim() ?? line, body: rest.join("|").trim() || "—" };
              });
            setEn({ transportModes: modes });
          }}
          placeholder="Judul | Deskripsi (satu baris per mode)"
        />
      </Section>

      <Section title="Transportasi (ID)">
        <textarea
          className={`${inputClass()} resize-y font-mono text-xs`}
          rows={8}
          value={profileId.transportModes.map((m) => `${m.title} | ${m.body}`).join("\n")}
          onChange={(e) => {
            const modes = e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const [title, ...rest] = line.split("|");
                return { title: title?.trim() ?? line, body: rest.join("|").trim() || "—" };
              });
            setId({ transportModes: modes });
          }}
        />
      </Section>

      <Section title="Wilayah (distrik)">
        <textarea
          className={`${inputClass()} resize-y`}
          rows={4}
          value={profileEn.districts.join("\n")}
          onChange={(e) => {
            const districts = linesToJson(e.target.value);
            setEn({ districts });
            setId({ districts });
          }}
          placeholder="Satu nama per baris (sama EN & ID)"
        />
      </Section>

      <Section title="Landmark (EN) — ringkas">
        <textarea
          className={`${inputClass()} resize-y font-mono text-xs`}
          rows={10}
          value={profileEn.landmarks
            .map((l) => `${l.rank}. ${l.title}${l.rating ? ` ★${l.rating}` : ""} | ${l.body}`)
            .join("\n")}
          onChange={(e) => {
            const landmarks = e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, i) => {
                const rankMatch = line.match(/^(\d+)\.\s*/);
                const rank = rankMatch ? Number(rankMatch[1]) : i + 1;
                const rest = rankMatch ? line.slice(rankMatch[0].length) : line;
                const [titlePart, ...bodyParts] = rest.split("|");
                const title = titlePart?.replace(/\s*★[\d.]+/, "").trim() ?? rest;
                const ratingMatch = titlePart?.match(/★([\d.]+)/);
                return {
                  rank,
                  title,
                  rating: ratingMatch ? Number(ratingMatch[1]) : undefined,
                  body: bodyParts.join("|").trim() || title,
                  mapsQuery: `${title.replaceAll(" ", "+")}+${cityNameEn}`,
                };
              });
            setEn({ landmarks });
          }}
        />
      </Section>

      <Section title="Galeri (judul | URL gambar)">
        <textarea
          className={`${inputClass()} resize-y font-mono text-xs`}
          rows={6}
          value={profileEn.gallery.map((g) => `${g.title} | ${g.image}`).join("\n")}
          onChange={(e) => {
            const gallery = e.target.value
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const [title, ...url] = line.split("|");
                return { title: title?.trim() ?? "Photo", image: url.join("|").trim() };
              })
              .filter((g) => g.image);
            setEn({ gallery });
            setId({ gallery: gallery.map((g) => ({ ...g, title: g.title })) });
          }}
        />
      </Section>

      <Section title="JSON lanjutan (raw)">
        <p className="text-[11px] text-charcoal/45">
          Disimpan ke kolom <code>profile_json_en</code> / <code>profile_json_id</code> di Sheet. Form di atas mengubah JSON ini otomatis.
        </p>
      </Section>
    </div>
  );
}