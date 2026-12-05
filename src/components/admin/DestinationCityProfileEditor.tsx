"use client";

import { DestinationProfileImageField } from "@/components/admin/DestinationProfileImageField";
import type {
  CityGalleryItem,
  CityLandmark,
  CityProfileFact,
  CityTestimonial,
  CityTransportMode,
  CityTravelerInsight,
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

function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const next = index + dir;
  if (next < 0 || next >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item as T);
  return copy;
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md border border-dashed border-stone-300 px-3 py-1.5 text-xs font-semibold text-charcoal/60 hover:border-gold/50 hover:text-charcoal"
    >
      + {label}
    </button>
  );
}

function RowActions({
  index,
  total,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        className="text-[10px] font-semibold text-charcoal/45 disabled:opacity-30"
      >
        Naik
      </button>
      <button
        type="button"
        disabled={index >= total - 1}
        onClick={() => onMove(1)}
        className="text-[10px] font-semibold text-charcoal/45 disabled:opacity-30"
      >
        Turun
      </button>
      <button type="button" onClick={onRemove} className="text-[10px] font-semibold text-charcoal/45 hover:text-red-700">
        Hapus
      </button>
    </div>
  );
}

function StringItemList({
  items,
  onChange,
  addLabel,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            className={inputClass()}
            value={item}
            placeholder={placeholder}
            onChange={(e) => onChange(items.map((row, i) => (i === index ? e.target.value : row)))}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            className="shrink-0 text-[10px] font-semibold text-charcoal/45 hover:text-red-700"
          >
            Hapus
          </button>
        </div>
      ))}
      <AddButton label={addLabel} onClick={() => onChange([...items, ""])} />
    </div>
  );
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

function weatherTipsForEditor(tips: CityWeatherSeasonTip[] | undefined): CityWeatherSeasonTip[] {
  if (tips) return tips;
  return WEATHER_TIP_IDS.map((id) => emptyWeatherTip(id));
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
  const list = weatherTipsForEditor(tips);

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
        Tiap kartu musim punya judul, penjelasan, dan daftar barang bawaan. Tambah item satu per satu.
      </p>
      {list.map((tip, index) => (
        <div key={tip.id} className="rounded-md border border-stone-200/90 bg-parchment/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-gold">
              {idLabel[tip.id] ?? `Musim ${index + 1}`}
            </p>
            <RowActions
              index={index}
              total={list.length}
              onMove={(dir) => onChange(moveItem(list, index, dir))}
              onRemove={() => onChange(list.filter((row) => row.id !== tip.id))}
            />
          </div>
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
          <div className="mt-2">
            <span className={labelClass()}>Barang bawaan</span>
            <div className="mt-1">
              <StringItemList
                items={tip.pack}
                onChange={(pack) => updateTip(tip.id, { pack })}
                addLabel="Tambah barang"
                placeholder="Sunscreen"
              />
            </div>
          </div>
        </div>
      ))}
      <AddButton
        label="Tambah musim"
        onClick={() => onChange([...list, emptyWeatherTip(`extra-${Date.now().toString(36)}`)])}
      />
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
    const next = patchEn(profileEn, patch);
    emit(next, next);
  }

  function setLandmarks(next: CityLandmark[]) {
    setEn({ landmarks: next.map((item, index) => ({ ...item, rank: index + 1 })) });
  }

  function setGallery(next: CityGalleryItem[]) {
    setEn({ gallery: next });
  }

  function setModes(next: CityTransportMode[]) {
    setEn({ transportModes: next });
  }

  function setInsights(next: CityTravelerInsight[]) {
    setEn({ travelerInsights: next });
  }

  function setStories(next: CityTestimonial[]) {
    setEn({ testimonials: next });
  }

  async function enrichFromGoogle() {
    if (!slug.trim() || !cityNameEn.trim()) {
      onMessage("Isi nama kota dan slug dulu.");
      return;
    }
  if (!confirm("Isi ulang profil dari Google + template? Data profil saat ini akan ditimpa.")) {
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

      <Section title="Hero & kota sekilas" defaultOpen>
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

      <Section title="Jakarta at a glance" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.profileTitle}
            onChange={(e) => setEn({ profileTitle: e.target.value })}
          />
        </label>
        <div>
          <span className={labelClass()}>Foto kartu peta</span>
          <p className="mt-1 text-[11px] text-charcoal/50">
            Kalau kosong, situs memakai foto hero kota yang ada di atas form ini.
          </p>
          <div className="mt-2">
            <DestinationProfileImageField
              citySlug={slug}
              imageSlot="glance"
              slotPrefix="glance"
              image={profileEn.glanceImage ?? ""}
              fallbackImage={profileEn.glanceImage?.trim() ? undefined : heroImage}
              fallbackHint="Tampilan saat ini memakai foto hero. Unggah untuk memakai foto sendiri di kartu ini."
              busy={busy}
              preset="wide"
              onChange={(url) => setEn({ glanceImage: url })}
              onError={onMessage}
            />
          </div>
        </div>
        <FactsEditor facts={profileEn.facts} onChange={(facts) => setEn({ facts })} locale="EN" />
      </Section>

      <Section title="Transportation options" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.transportTitle}
            onChange={(e) => setEn({ transportTitle: e.target.value })}
          />
        </label>
        <label className="block">
          <span className={labelClass()}>Pengantar</span>
          <textarea
            className={`${inputClass()} resize-y`}
            rows={2}
            value={profileEn.transportIntro}
            onChange={(e) => setEn({ transportIntro: e.target.value })}
          />
        </label>
        <div>
          <span className={labelClass()}>Foto kartu sewa mobil</span>
          <p className="mt-1 text-[11px] text-charcoal/50">
            Kalau kosong, situs memakai foto hero kota.
          </p>
          <div className="mt-2">
            <DestinationProfileImageField
              citySlug={slug}
              imageSlot="transport"
              slotPrefix="transport"
              image={profileEn.transportImage ?? ""}
              fallbackImage={profileEn.transportImage?.trim() ? undefined : heroImage}
              fallbackHint="Tampilan saat ini memakai foto hero. Unggah untuk memakai foto sendiri di kartu ini."
              busy={busy}
              preset="wide"
              onChange={(url) => setEn({ transportImage: url })}
              onError={onMessage}
            />
          </div>
        </div>
        <div className="space-y-3">
          {profileEn.transportModes.map((mode, index) => (
            <div key={index} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Opsi {index + 1}</span>
                <RowActions
                  index={index}
                  total={profileEn.transportModes.length}
                  onMove={(dir) => setModes(moveItem(profileEn.transportModes, index, dir))}
                  onRemove={() => setModes(profileEn.transportModes.filter((_, i) => i !== index))}
                />
              </div>
              <label className="block">
                <span className={labelClass()}>Nama</span>
                <input
                  className={inputClass()}
                  value={mode.title}
                  placeholder="MRT"
                  onChange={(e) =>
                    setModes(profileEn.transportModes.map((row, i) => (i === index ? { ...row, title: e.target.value } : row)))
                  }
                />
              </label>
              <label className="mt-2 block">
                <span className={labelClass()}>Penjelasan</span>
                <textarea
                  className={`${inputClass()} resize-y`}
                  rows={2}
                  value={mode.body}
                  onChange={(e) =>
                    setModes(profileEn.transportModes.map((row, i) => (i === index ? { ...row, body: e.target.value } : row)))
                  }
                />
              </label>
            </div>
          ))}
          <AddButton label="Tambah opsi transport" onClick={() => setModes([...profileEn.transportModes, { title: "", body: "" }])} />
        </div>
      </Section>

      <Section title="Weather, time & packing">
        <p className="text-[11px] leading-relaxed text-charcoal/55">
          Angka cuaca dan jam kota di situs diambil otomatis dari latitude, longitude, dan timezone di bagian atas.
          Teks musim dan daftar bawaan diatur di Seasons & packing. Tips praktis diatur di Good to know.
        </p>
      </Section>

      <Section title="Seasons & packing" defaultOpen>
        <WeatherTipsEditor
          tips={profileEn.weatherSeasonTips}
          onChange={(weatherSeasonTips) => setEn({ weatherSeasonTips })}
          locale="EN"
        />
      </Section>

      <Section title="Good to know" defaultOpen>
        <div className="space-y-3">
          {(profileEn.travelerInsights ?? []).map((item, index) => (
            <div key={index} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Tips {index + 1}</span>
                <RowActions
                  index={index}
                  total={(profileEn.travelerInsights ?? []).length}
                  onMove={(dir) => setInsights(moveItem(profileEn.travelerInsights ?? [], index, dir))}
                  onRemove={() => setInsights((profileEn.travelerInsights ?? []).filter((_, i) => i !== index))}
                />
              </div>
              <label className="block">
                <span className={labelClass()}>Judul</span>
                <input
                  className={inputClass()}
                  value={item.title}
                  onChange={(e) =>
                    setInsights(
                      (profileEn.travelerInsights ?? []).map((row, i) =>
                        i === index ? { ...row, title: e.target.value } : row,
                      ),
                    )
                  }
                />
              </label>
              <label className="mt-2 block">
                <span className={labelClass()}>Penjelasan</span>
                <textarea
                  className={`${inputClass()} resize-y`}
                  rows={2}
                  value={item.body}
                  onChange={(e) =>
                    setInsights(
                      (profileEn.travelerInsights ?? []).map((row, i) =>
                        i === index ? { ...row, body: e.target.value } : row,
                      ),
                    )
                  }
                />
              </label>
            </div>
          ))}
          <AddButton
            label="Tambah tips"
            onClick={() => setInsights([...(profileEn.travelerInsights ?? []), { title: "", body: "" }])}
          />
        </div>
      </Section>

      <Section title="District list" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.districtsTitle}
            onChange={(e) => setEn({ districtsTitle: e.target.value })}
          />
        </label>
        <StringItemList
          items={profileEn.districts}
          onChange={(districts) => setEn({ districts })}
          addLabel="Tambah distrik"
          placeholder="Menteng"
        />
      </Section>

      <Section title="Must-visit attractions" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.landmarksTitle}
            onChange={(e) => setEn({ landmarksTitle: e.target.value })}
          />
        </label>
        <div className="space-y-3">
          {profileEn.landmarks.map((landmark, index) => {
            const inherited =
              landmark.image?.trim()
                ? ""
                : profileEn.gallery[landmark.rank - 1]?.image?.trim() || heroImage;
            return (
              <div key={`${landmark.imageSlot ?? "lm"}-${index}`} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Atraksi {index + 1}</span>
                  <RowActions
                    index={index}
                    total={profileEn.landmarks.length}
                    onMove={(dir) => setLandmarks(moveItem(profileEn.landmarks, index, dir))}
                    onRemove={() => setLandmarks(profileEn.landmarks.filter((_, i) => i !== index))}
                  />
                </div>
                <DestinationProfileImageField
                  citySlug={slug}
                  imageSlot={landmark.imageSlot}
                  slotPrefix={`landmark-${index + 1}`}
                  image={landmark.image ?? ""}
                  fallbackImage={inherited || undefined}
                  fallbackHint="Belum ada foto sendiri. Situs memakai foto galeri urutan yang sama, atau foto hero."
                  busy={busy}
                  preset="card"
                  onChange={(url, imageSlot) =>
                    setLandmarks(
                      profileEn.landmarks.map((row, i) => (i === index ? { ...row, image: url, imageSlot } : row)),
                    )
                  }
                  onError={onMessage}
                />
                <label className="mt-2 block">
                  <span className={labelClass()}>Nama</span>
                  <input
                    className={inputClass()}
                    value={landmark.title}
                    onChange={(e) =>
                      setLandmarks(
                        profileEn.landmarks.map((row, i) => (i === index ? { ...row, title: e.target.value } : row)),
                      )
                    }
                  />
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-[6rem_1fr]">
                  <label className="block">
                    <span className={labelClass()}>Rating</span>
                    <input
                      className={inputClass()}
                      type="number"
                      min={0}
                      max={5}
                      step="0.1"
                      value={landmark.rating ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const rating = raw ? Number(raw) : undefined;
                        setLandmarks(
                          profileEn.landmarks.map((row, i) =>
                            i === index ? { ...row, rating: Number.isFinite(rating) ? rating : undefined } : row,
                          ),
                        );
                      }}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClass()}>Pencarian peta</span>
                    <input
                      className={inputClass()}
                      value={landmark.mapsQuery ?? ""}
                      placeholder={`${landmark.title || "Monas"} ${cityNameEn}`.trim()}
                      onChange={(e) =>
                        setLandmarks(
                          profileEn.landmarks.map((row, i) => (i === index ? { ...row, mapsQuery: e.target.value } : row)),
                        )
                      }
                    />
                  </label>
                </div>
                <label className="mt-2 block">
                  <span className={labelClass()}>Deskripsi</span>
                  <textarea
                    className={`${inputClass()} resize-y`}
                    rows={2}
                    value={landmark.body}
                    onChange={(e) =>
                      setLandmarks(
                        profileEn.landmarks.map((row, i) => (i === index ? { ...row, body: e.target.value } : row)),
                      )
                    }
                  />
                </label>
              </div>
            );
          })}
          <AddButton
            label="Tambah atraksi"
            onClick={() =>
              setLandmarks([
                ...profileEn.landmarks,
                { rank: profileEn.landmarks.length + 1, title: "", body: "", mapsQuery: "", image: "", imageSlot: "" },
              ])
            }
          />
        </div>
      </Section>

      <Section title="Galeri foto" defaultOpen>
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.galleryTitle}
            onChange={(e) => setEn({ galleryTitle: e.target.value })}
          />
        </label>
        <p className="text-[11px] text-charcoal/50">
          Carousel di halaman kota. Foto galeri juga jadi cadangan thumbnail atraksi kalau atraksi itu belum punya foto sendiri.
        </p>
        <div className="space-y-3">
          {profileEn.gallery.map((item, index) => (
            <div key={`${item.imageSlot ?? "g"}-${index}`} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Foto {index + 1}</span>
                <RowActions
                  index={index}
                  total={profileEn.gallery.length}
                  onMove={(dir) => setGallery(moveItem(profileEn.gallery, index, dir))}
                  onRemove={() => setGallery(profileEn.gallery.filter((_, i) => i !== index))}
                />
              </div>
              <DestinationProfileImageField
                citySlug={slug}
                imageSlot={item.imageSlot}
                slotPrefix={`gallery-${index + 1}`}
                image={item.image}
                busy={busy}
                preset="wide"
                onChange={(url, imageSlot) =>
                  setGallery(profileEn.gallery.map((row, i) => (i === index ? { ...row, image: url, imageSlot } : row)))
                }
                onError={onMessage}
              />
              <label className="mt-2 block">
                <span className={labelClass()}>Keterangan</span>
                <input
                  className={inputClass()}
                  value={item.title}
                  onChange={(e) =>
                    setGallery(profileEn.gallery.map((row, i) => (i === index ? { ...row, title: e.target.value } : row)))
                  }
                />
              </label>
            </div>
          ))}
          <AddButton
            label="Tambah foto"
            onClick={() => setGallery([...profileEn.gallery, { title: "", image: "", imageSlot: "" }])}
          />
        </div>
      </Section>

      <Section title="Traveler stories">
        <label className="block">
          <span className={labelClass()}>Judul section</span>
          <input
            className={inputClass()}
            value={profileEn.testimonialsTitle}
            onChange={(e) => setEn({ testimonialsTitle: e.target.value })}
          />
        </label>
        <div className="space-y-3">
          {profileEn.testimonials.map((story, index) => (
            <div key={index} className="rounded-md border border-stone-200/90 bg-parchment/40 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-gold">Cerita {index + 1}</span>
                <RowActions
                  index={index}
                  total={profileEn.testimonials.length}
                  onMove={(dir) => setStories(moveItem(profileEn.testimonials, index, dir))}
                  onRemove={() => setStories(profileEn.testimonials.filter((_, i) => i !== index))}
                />
              </div>
              <label className="block">
                <span className={labelClass()}>Kutipan</span>
                <textarea
                  className={`${inputClass()} resize-y`}
                  rows={2}
                  value={story.quote}
                  onChange={(e) =>
                    setStories(profileEn.testimonials.map((row, i) => (i === index ? { ...row, quote: e.target.value } : row)))
                  }
                />
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass()}>Nama</span>
                  <input
                    className={inputClass()}
                    value={story.name}
                    onChange={(e) =>
                      setStories(profileEn.testimonials.map((row, i) => (i === index ? { ...row, name: e.target.value } : row)))
                    }
                  />
                </label>
                <label className="block">
                  <span className={labelClass()}>Asal</span>
                  <input
                    className={inputClass()}
                    value={story.place}
                    onChange={(e) =>
                      setStories(
                        profileEn.testimonials.map((row, i) => (i === index ? { ...row, place: e.target.value } : row)),
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
          <AddButton
            label="Tambah cerita"
            onClick={() => setStories([...profileEn.testimonials, { quote: "", name: "", place: "" }])}
          />
        </div>
      </Section>
    </div>
  );
}