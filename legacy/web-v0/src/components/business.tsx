"use client"

import {
  ArrowLeft, ArrowRight, AudioLines, Barcode, Building2, Camera, Check,
  ChevronRight, CircleAlert, Clock3, Crosshair, MapPin, MapPinned, MessageCircle, Mic,
  PencilLine, Plus, Store, Volume2, X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, MouseEvent, ReactNode } from "react";
import { api } from "@/shared/api";
import type { Session } from "@/shared/api";
import { speak, useSpeech } from "@/components/speech";
import type { IdentificationResult } from "@/shared/identification";
import "./business.css";

type Coordinates = { lat: number; lng: number };
type Business = {
  id: string;
  name: string;
  address: string;
  category: string;
  specialties: string | null;
  hours: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  allowsRequests: boolean;
};

type Inventory = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  barcode: string | null;
  technical: string | null;
  image: string | null;
  confidence: number | null;
  price: number | null;
  quantity: number | null;
  status: string;
  verifiedAt: string | null;
};

type RequestAnswer = "available" | "unavailable" | "not_sold" | "later";
type MerchantRequest = {
  id: string;
  query: string;
  productName: string | null;
  createdAt: string;
  answer: RequestAnswer | null;
};

type BusinessDashboard = {
  business: Business | null;
  products: Inventory[];
  requests: MerchantRequest[];
  metrics: {
    searches: number;
    referrals: number;
    answered: number;
    successfulVisits: number;
    unfulfilled: number;
    topProducts: { name: string; count: number }[];
  };
};

type VisionBusinessProps = {
  session: Session | null;
  onAccount: () => void;
  onMessages: () => void;
};

type EntryMode = "voice" | "photo" | "barcode" | "manual";
type BusinessTab = "catalog" | "requests" | "perspective";
type BusinessFields = {
  name: string;
  address: string;
  category: string;
  specialties: string;
  hours: string;
  phone: string;
};

type ProductDraft = {
  name: string;
  category: string;
  brand: string;
  model: string;
  barcode: string;
  technical: string;
  aliases: string[];
  image?: string;
  confidence?: number;
  price: string;
  available: boolean;
  selected: boolean;
};

const blankBusiness: BusinessFields = {
  name: "",
  address: "",
  category: "",
  specialties: "",
  hours: "",
  phone: "",
};

const questions: { field: keyof BusinessFields; prompt: string; label: string; hint: string }[] = [
  { field: "name", prompt: "İşletmenizin adı nedir?", label: "İşletme adı", hint: "Ör. Yıldız Hırdavat" },
  { field: "address", prompt: "İşletmeniz nerede bulunuyor?", label: "Adres", hint: "Mahalle, cadde ve kapı numarası" },
  { field: "category", prompt: "Ne tür ürünler satıyorsunuz?", label: "Faaliyet alanı", hint: "Ör. Hırdavat, rulman, elektrik malzemeleri" },
  { field: "specialties", prompt: "Hangi ürün veya markalarda uzmanlaşıyorsunuz?", label: "Uzmanlık alanı", hint: "Ör. SKF rulmanlar ve paslanmaz bağlantı elemanları" },
  { field: "hours", prompt: "Hangi saatlerde çalışıyorsunuz?", label: "Çalışma saatleri", hint: "Ör. Pzt–Cmt 09:00–18:00" },
  { field: "phone", prompt: "Müşteriler size nasıl ulaşabilir?", label: "İşletme telefonu", hint: "Ör. 0312 000 00 00" },
];

const entryModes = [
  { id: "voice", label: "Sesle ekle", detail: "Ürünü tarif edin", Icon: Mic },
  { id: "photo", label: "Fotoğrafla tara", detail: "Ürün veya raf fotoğrafı", Icon: Camera },
  { id: "barcode", label: "Barkod ekle", detail: "Okutun veya numarayı yazın", Icon: Barcode },
  { id: "manual", label: "Elle ekle", detail: "Ürün bilgisini yazın", Icon: PencilLine },
] as const;

const requestAnswers: Record<RequestAnswer, string> = {
  available: "Evet, var",
  unavailable: "Şu anda yok",
  not_sold: "Bu ürünü satmıyorum",
  later: "Daha sonra",
};

const currency = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });
const startingPin = { lat: 39.9701, lng: 32.7499 };
const tileSize = 256;

function messageOf(value: unknown) {
  return value instanceof Error ? value.message : "İşlem tamamlanamadı. Yeniden deneyin.";
}

function blankProduct(selected = true): ProductDraft {
  return { name: "", category: "", brand: "", model: "", barcode: "", technical: "", aliases: [], price: "", available: false, selected };
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Tarih bilinmiyor" : dateFormat.format(date);
}

function inventoryStatus(status: string) {
  switch (status) {
    case "verified":
    case "available": return { label: "Güncel olarak doğrulandı", kind: "verified" };
    case "reported":
    case "customer_reported":
    case "observed": return { label: "Müşteri bildirdi", kind: "neutral" };
    case "unavailable":
    case "not_available": return { label: "Mevcut değil", kind: "unavailable" };
    case "stale": return { label: "Yeniden doğrulayın", kind: "stale" };
    case "likely": return { label: "Bulunma ihtimali var", kind: "stale" };
    default: return { label: "Katalogda", kind: "neutral" };
  }
}

function InlineError({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="vb-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{children}</p>;
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog className="vb-dialog" ref={ref} onCancel={onClose} aria-label={title}>
      <div className="vb-dialog-header">
        <h2>{title}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}

function pixelLocation({ lat, lng }: Coordinates, zoom: number) {
  const scale = tileSize * 2 ** zoom;
  const sin = Math.sin(lat * Math.PI / 180);
  return { x: (lng + 180) / 360 * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
}

function pinLocation(x: number, y: number, zoom: number): Coordinates {
  const scale = tileSize * 2 ** zoom;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / scale))) * 180 / Math.PI;
  const lng = (x / scale * 360 + 180) % 360 - 180;
  return { lat: Math.round(lat * 1000000) / 1000000, lng: Math.round(lng * 1000000) / 1000000 };
}

function MapPicker({ pin, onPin, onClose }: { pin: Coordinates | null; onPin: (value: Coordinates) => void; onClose: () => void }) {
  const [point, setPoint] = useState(pin ?? startingPin);
  const [zoom, setZoom] = useState(14);
  const [center, setCenter] = useState(pin ?? startingPin);
  const [error, setError] = useState("");
  const width = 512;
  const height = 276;
  const origin = pixelLocation(center, zoom);
  const marker = pixelLocation(point, zoom);
  const left = origin.x - width / 2;
  const top = origin.y - height / 2;
  const minX = Math.floor(left / tileSize);
  const minY = Math.floor(top / tileSize);
  const maxX = Math.floor((left + width) / tileSize);
  const maxY = Math.floor((top + height) / tileSize);
  const count = 2 ** zoom;
  const tiles = [];
  for (let x = minX; x <= maxX; x++) {
    for (let y = minY; y <= maxY; y++) {
      if (y < 0 || y >= count) continue;
      const wrappedX = ((x % count) + count) % count;
      tiles.push({ id: [zoom, wrappedX, y].join("/"), x: (x * tileSize - left) / width * 100, y: (y * tileSize - top) / height * 100 });
    }
  }

  function choosePoint(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      setPoint(center);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = left + (event.clientX - rect.left) / rect.width * width;
    const y = top + (event.clientY - rect.top) / rect.height * height;
    setPoint(pinLocation(x, y, zoom));
  }

  function move(x: number, y: number) {
    setCenter(pinLocation(origin.x + x, Math.min(count * tileSize - 1, Math.max(1, origin.y + y)), zoom));
  }

  function updateCoordinates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const lat = Number(String(data.get("lat")).replace(",", "."));
    const lng = Number(String(data.get("lng")).replace(",", "."));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) {
      setError("Geçerli bir enlem ve boylam girin.");
      return;
    }
    setError("");
    setPoint({ lat, lng });
    setCenter({ lat, lng });
  }

  return (
    <Dialog title="Haritada konum seç" onClose={onClose}>
      <p className="muted">İşletmenizin konumuna dokunun veya koordinatları girin.</p>
      <div className="vb-map">
        <button className="vb-map-target" type="button" onClick={choosePoint} aria-label="Haritada konum seç, klavyeyle harita merkezini seç">
          {tiles.map((tile) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="vb-map-tile" key={tile.id} src={"https://tile.openstreetmap.org/" + tile.id + ".png"} alt="" draggable={false}
              style={{ left: tile.x + "%", top: tile.y + "%", width: tileSize / width * 100 + "%", height: tileSize / height * 100 + "%" }} />
          ))}
          <MapPin className="vb-map-marker" size={31} fill="#f3f9ff" color="#041125" aria-hidden="true" style={{ left: (marker.x - left) / width * 100 + "%", top: (marker.y - top) / height * 100 + "%" }} />
        </button>
        <a className="vb-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </div>
      <div className="vb-map-controls" role="group" aria-label="Harita hareketi">
        <button className="icon-button" type="button" onClick={() => move(-160, 0)} aria-label="Batıya kaydır">←</button>
        <button className="icon-button" type="button" onClick={() => move(0, -110)} aria-label="Kuzeye kaydır">↑</button>
        <button className="icon-button" type="button" onClick={() => move(0, 110)} aria-label="Güneye kaydır">↓</button>
        <button className="icon-button" type="button" onClick={() => move(160, 0)} aria-label="Doğuya kaydır">→</button>
        <button className="icon-button" type="button" onClick={() => setZoom((value) => Math.max(3, value - 1))} disabled={zoom <= 3} aria-label="Uzaklaştır">−</button>
        <button className="icon-button" type="button" onClick={() => setZoom((value) => Math.min(18, value + 1))} disabled={zoom >= 18} aria-label="Yakınlaştır">+</button>
      </div>
      <form key={point.lat + "/" + point.lng} className="vb-coordinate-form" onSubmit={updateCoordinates}>
        <label>Enlem<input name="lat" inputMode="decimal" defaultValue={point.lat} required /></label>
        <label>Boylam<input name="lng" inputMode="decimal" defaultValue={point.lng} required /></label>
        <button type="submit" className="button secondary">Haritada göster</button>
      </form>
      <InlineError>{error}</InlineError>
      <div className="vb-dialog-actions"><button type="button" className="button primary" onClick={() => { onPin(point); onClose(); }}>Konumu onayla <Check size={18} aria-hidden="true" /></button></div>
    </Dialog>
  );
}

function Setup({
  business,
  onSave,
  onBack,
}: {
  business: Business | null;
  onSave: (openPhoto: boolean) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(business ? 7 : 0);
  const [fields, setFields] = useState<BusinessFields>(() => business ? {
    name: business.name, address: business.address, category: business.category,
    specialties: business.specialties ?? "", hours: business.hours ?? "", phone: business.phone ?? "",
  } : blankBusiness);
  const [pin, setPin] = useState<Coordinates | null>(() => business?.lat != null && business.lng != null ? { lat: business.lat, lng: business.lng } : null);
  const [allowsRequests, setAllowsRequests] = useState(business?.allowsRequests ?? false);
  const [openPhoto, setOpenPhoto] = useState(false);
  const [spokenPrompts, setSpokenPrompts] = useState(false);
  const [map, setMap] = useState(false);
  const [finding, setFinding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const question = questions[step];
  const prompt = question?.prompt ?? "Ürünlerinizi fotoğraf çekerek eklemek ister misiniz?";
  const voice = useSpeech((transcript) => {
    if (question) {
      setFields((current) => ({ ...current, [question.field]: transcript }));
      return;
    }
    if (step === 6) {
      const words = transcript.toLocaleLowerCase("tr-TR");
      if (/hayır|istemiyorum|sonra/.test(words)) setOpenPhoto(false);
      else if (/evet|isterim|çekelim/.test(words)) setOpenPhoto(true);
    }
  });

  useEffect(() => {
    if (spokenPrompts && step < 7) speak(prompt);
  }, [prompt, spokenPrompts, step]);

  function locate() {
    setError("");
    if (!navigator.geolocation) {
      setError("Bu tarayıcıda konum alınamıyor. Haritadan konum seçebilirsiniz.");
      return;
    }
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPin({ lat: coords.latitude, lng: coords.longitude }); setFinding(false); },
      () => { setError("Konum alınamadı. Konum iznini kontrol edin veya haritadan seçin."); setFinding(false); },
      { timeout: 10000, maximumAge: 30000 },
    );
  }

  function moveTo(next: number) {
    if (voice.listening) voice.stop();
    setError("");
    setStep(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 7) {
      if (step < 3 && question && !fields[question.field].trim()) {
        setError(question.label + " girin.");
        return;
      }
      if (step === 1 && !pin) {
        setError("Yakındaki aramalarda görünmek için haritada konum seçin.");
        return;
      }
      moveTo(step + 1);
      return;
    }
    if (busy) return;
    if (!fields.name.trim() || !fields.address.trim() || !fields.category.trim() || !pin) {
      setError("İşletme adı, faaliyet alanı, adres ve harita konumu gerekli.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("onboarding", { ...fields, ...pin, allowsRequests });
      onSave(openPhoto);
    } catch (value) {
      setError(messageOf(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="vb-setup" aria-labelledby="vb-setup-title">
      <div className="vb-setup-heading">
        <span className="vb-stage-icon"><Building2 size={24} aria-hidden="true" /></span>
        <div><h1 id="vb-setup-title">{business ? "İşletme bilgileri" : "İşletmenizi kurun"}</h1><p className="muted">{business ? "Müşterilerin göreceği bilgileri düzenleyin." : "Yanıtlarınızı söyleyin veya yazın. Bilgileri kaydetmeden önce gözden geçireceksiniz."}</p></div>
      </div>
      {step < 7 && (
        <div className="vb-progress">
          <progress value={step + 1} max={7} aria-label="Kurulum ilerlemesi" />
          <span>Adım {step + 1} / 7</span>
        </div>
      )}
      <form className="vb-form" onSubmit={handleSubmit}>
        {step < 7 ? (
          <>
            <div className="vb-question">
              <h2>{prompt}</h2>
              <button type="button" className="icon-button" onClick={() => speak(prompt)} aria-label="Soruyu sesli oku"><Volume2 size={20} /></button>
            </div>
            <button type="button" className="button primary vb-voice-button" onClick={() => voice.listening ? voice.stop() : voice.listen()} disabled={!voice.supported}>
              {voice.listening ? <AudioLines size={22} aria-hidden="true" /> : <Mic size={22} aria-hidden="true" />}
              {voice.listening ? "Dinlemeyi durdur" : "Sesli yanıt ver"}
            </button>
            {!voice.supported && <p className="muted vb-small">Ses tanıma bu tarayıcıda kullanılamıyor. Yanıtınızı yazabilirsiniz.</p>}
            <InlineError>{voice.error ?? undefined}</InlineError>
            {question ? (
              <label>{question.label}
                <input value={fields[question.field]} placeholder={question.hint} type={question.field === "phone" ? "tel" : "text"} maxLength={question.field === "address" ? 280 : 160} required={step < 3}
                  onChange={(event) => setFields((current) => ({ ...current, [question.field]: event.target.value }))} />
              </label>
            ) : (
              <fieldset className="vb-binary">
                <legend>Fotoğrafla ürün ekleme</legend>
                <label><input type="radio" checked={openPhoto} onChange={() => setOpenPhoto(true)} name="scan-choice" /> Evet, fotoğrafla ekle</label>
                <label><input type="radio" checked={!openPhoto} onChange={() => setOpenPhoto(false)} name="scan-choice" /> Daha sonra</label>
              </fieldset>
            )}
            {step === 1 && (
              <div className="vb-location">
                <button type="button" className="button secondary" onClick={locate} disabled={finding}><Crosshair size={18} aria-hidden="true" /> {finding ? "Konum alınıyor…" : "Konumumu kullan"}</button>
                <button type="button" className="button secondary" onClick={() => setMap(true)}><MapPinned size={18} aria-hidden="true" /> Haritadan seç</button>
                {pin && <span className="vb-tag vb-tag-verified"><Check size={14} aria-hidden="true" /> Konum seçildi</span>}
              </div>
            )}
            <label className="vb-check vb-small"><input type="checkbox" checked={spokenPrompts} onChange={(event) => setSpokenPrompts(event.target.checked)} /> Soruları sesli oku</label>
          </>
        ) : (
          <>
            <h2>{business ? "Profili düzenle" : "Bilgilerinizi onaylayın"}</h2>
            <div className="vb-fields">
              {questions.map(({ field, label }) => (
                <label key={field}>{label}
                  <input type={field === "phone" ? "tel" : "text"} value={fields[field]} maxLength={field === "address" ? 280 : 160}
                    onChange={(event) => setFields((current) => ({ ...current, [field]: event.target.value }))}
                    required={field === "name" || field === "address" || field === "category"} />
                </label>
              ))}
            </div>
            <div className="vb-location">
              <button type="button" className="button secondary" onClick={locate} disabled={finding}><Crosshair size={19} aria-hidden="true" /> {finding ? "Konum alınıyor…" : "Konumumu kullan"}</button>
              <button type="button" className="button secondary" onClick={() => setMap(true)}><MapPinned size={19} aria-hidden="true" /> {pin ? "Harita konumunu düzenle" : "Haritadan konum seç"}</button>
              {pin && <span className="vb-tag vb-tag-verified"><Check size={14} aria-hidden="true" /> Konum seçildi</span>}
            </div>
            <label className="vb-check"><input type="checkbox" checked={allowsRequests} onChange={(event) => setAllowsRequests(event.target.checked)} /> Yakınımdaki müşterilerden ürün talepleri almak istiyorum.</label>
          </>
        )}
        <InlineError>{error}</InlineError>
        <div className="vb-form-actions">
          {(step > 0 || business) && <button type="button" className="button secondary" onClick={() => business ? onBack() : moveTo(step - 1)} disabled={busy}><ArrowLeft size={18} aria-hidden="true" /> {business ? "Vazgeç" : "Geri"}</button>}
          <button type="submit" className="button primary" disabled={busy}>{busy ? "Kaydediliyor…" : step === 7 ? "İşletmeyi kaydet" : "Devam et"} <ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </form>
      {map && <MapPicker pin={pin} onPin={setPin} onClose={() => setMap(false)} />}
    </section>
  );
}

async function resizeProductPhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("En çok 10 MB büyüklüğünde bir JPG, PNG veya WebP fotoğrafı seçin.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Fotoğraf hazırlanamadı.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let image = canvas.toDataURL("image/jpeg", .84);
    if (image.length > 350000) image = canvas.toDataURL("image/jpeg", .64);
    return image;
  } finally {
    bitmap.close();
  }
}

type NativeBarcodeDetector = new (options?: { formats: string[] }) => {
  detect: (image: ImageBitmap) => Promise<{ rawValue: string }[]>;
};

function ProductComposer({ mode, onClose, onSaved }: { mode: EntryMode; onClose: () => void; onSaved: () => void }) {
  const [drafts, setDrafts] = useState<ProductDraft[]>(mode === "manual" || mode === "barcode" ? [blankProduct()] : []);
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const Detector = typeof window === "undefined" ? undefined : (window as Window & { BarcodeDetector?: NativeBarcodeDetector }).BarcodeDetector;
  const voice = useSpeech(setDescription);

  function updateDraft(index: number, change: Partial<ProductDraft>) {
    setDrafts((items) => items.map((draft, i) => index === i ? { ...draft, ...change } : draft));
  }

  async function identify(input: { imageDataUrl?: string; query?: string }) {
    setScanning(true);
    setError("");
    setNote("");
    try {
      const found = await api<IdentificationResult>("identify", { ...input, mode: "scan" });
      const products = found.products.map((product) => ({
        ...blankProduct(false),
        name: product.name,
        category: product.category ?? "",
        brand: product.brand ?? "",
        model: product.model ?? "",
        technical: Object.entries(product.specifications).map(([key, value]) => key + ": " + value).join(", "),
        aliases: product.aliases,
        image: input.imageDataUrl,
        confidence: product.confidence ?? undefined,
      }));
      setDrafts(products);
      setNote(found.clarification ?? (products.length ? "Ürün bilgilerini kontrol edin ve kaydetmek istediklerinizi işaretleyin." : "Ürün tanınamadı. Bilgileri elle ekleyebilirsiniz."));
    } catch (value) {
      setError(messageOf(value));
    } finally {
      setScanning(false);
    }
  }

  async function photoSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setScanning(true);
    try {
      const image = await resizeProductPhoto(file);
      setPhoto(image);
      await identify({ imageDataUrl: image });
    } catch (value) {
      setError(messageOf(value));
    } finally {
      setScanning(false);
    }
  }

  async function barcodeSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !Detector) return;
    if (file.size > 10 * 1024 * 1024 || !file.type.startsWith("image/")) {
      setError("En çok 10 MB büyüklüğünde bir barkod fotoğrafı seçin.");
      return;
    }
    setScanning(true);
    setError("");
    try {
      const image = await createImageBitmap(file);
      try {
        const matches = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"] }).detect(image);
        if (!matches[0]?.rawValue) throw new Error("Barkod okunamadı. Numarayı elle girebilirsiniz.");
        updateDraft(0, { barcode: matches[0].rawValue });
      } finally {
        image.close();
      }
    } catch (value) {
      setError(messageOf(value));
    } finally {
      setScanning(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = drafts.filter((draft) => draft.selected);
    if (!selected.length || scanning || busy) return;
    setError("");
    const products = selected.map(({ selected: checked, price, ...draft }) => {
      void checked;
      return { ...draft, price: price.trim() ? Number(price.trim().replace(",", ".")) : undefined };
    });
    if (products.some(({ name, category, price }) => !name.trim() || !category.trim() || (price !== undefined && (!Number.isFinite(price) || price < 0)))) {
      setError("Seçili ürünlerde ad ve kategori gerekli. Fiyat geçerli bir sayı olmalı.");
      return;
    }
    setBusy(true);
    try {
      await api("addProduct", { products });
      onSaved();
    } catch (value) {
      setError(messageOf(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={entryModes.find((entry) => entry.id === mode)?.label ?? "Ürün ekle"} onClose={onClose}>
      {mode === "photo" && (
        <div className="vb-upload">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Seçilen ürün veya raf" />
          )}
          <label className="button secondary"><Camera size={18} aria-hidden="true" /> Fotoğraf çek
            <input className="vb-file" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => void photoSelected(event)} disabled={scanning || busy} aria-label="Ürün fotoğrafı çek" />
          </label>
          <label className="button secondary">Galeriden seç
            <input className="vb-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void photoSelected(event)} disabled={scanning || busy} aria-label="Galeriden ürün fotoğrafı seç" />
          </label>
        </div>
      )}
      {mode === "voice" && (
        <div className="vb-form">
          <label>Ürün tarifi<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ör. SKF 608ZZ kapalı rulman, 8 × 22 × 7 mm" rows={3} maxLength={500} /></label>
          <div className="vb-location">
            <button type="button" className="button secondary" disabled={!voice.supported || scanning || busy} onClick={() => voice.listening ? voice.stop() : voice.listen()}><Mic size={18} aria-hidden="true" /> {voice.listening ? "Dinlemeyi durdur" : "Ürünü sesle tarif et"}</button>
            <button type="button" className="button primary" onClick={() => void identify({ query: description.trim() })} disabled={!description.trim() || scanning || busy || voice.listening}>Ürünü tanımla</button>
          </div>
          {!voice.supported && <p className="muted vb-small">Ses tanıma bu tarayıcıda kullanılamıyor. Ürünü yazarak tarif edebilirsiniz.</p>}
          <InlineError>{voice.error ?? undefined}</InlineError>
        </div>
      )}
      {mode === "barcode" && (
        Detector ? <label className="button secondary vb-barcode-button"><Barcode size={20} aria-hidden="true" /> Barkod fotoğrafı çek
          <input className="vb-file" type="file" accept="image/*" capture="environment" onChange={(event) => void barcodeSelected(event)} disabled={scanning || busy} aria-label="Barkod fotoğrafı çek" />
        </label> : <p className="muted">Bu tarayıcıda barkod okutma kullanılamıyor. Barkod numarasını yazabilirsiniz.</p>
      )}
      {scanning && <p className="vb-status" role="status">Ürün bilgileri okunuyor…</p>}
      {note && <p className="vb-status" role="status">{note}</p>}
      <InlineError>{error}</InlineError>
      <form className="vb-form" onSubmit={(event) => void save(event)}>
        {drafts.map((draft, index) => (
          <fieldset className="vb-draft" key={index} disabled={busy || scanning}>
            <legend>{draft.name || "Ürün bilgileri"}</legend>
            <label className="vb-check"><input type="checkbox" checked={draft.selected} onChange={(event) => updateDraft(index, { selected: event.target.checked })} /> Bu ürünü kaydet</label>
            {draft.confidence != null && <p className="muted vb-small">Ürün tanıma güveni %{Math.round(draft.confidence * 100)}</p>}
            <div className="vb-fields">
              {([
                ["name", "Ürün adı", "text"],
                ["category", "Kategori", "text"],
                ["brand", "Marka", "text"],
                ["model", "Model", "text"],
                ["barcode", "Barkod", "text"],
                ["price", "Fiyat (TL)", "decimal"],
              ] as const).map(([field, label, inputMode]) => (
                <label key={field}>{label}<input value={draft[field]} inputMode={inputMode} maxLength={field === "barcode" ? 64 : 160} required={draft.selected && (field === "name" || field === "category")}
                  onChange={(event) => updateDraft(index, { [field]: event.target.value })} /></label>
              ))}
            </div>
            <label>Teknik bilgiler<textarea value={draft.technical} onChange={(event) => updateDraft(index, { technical: event.target.value })} rows={2} maxLength={500} /></label>
            <label className="vb-check"><input type="checkbox" checked={draft.available} onChange={(event) => updateDraft(index, { available: event.target.checked })} /> Ürün şu anda işletmemde var.</label>
            {drafts.length > 1 && <button type="button" className="vb-text-button" onClick={() => setDrafts((items) => items.filter((_, i) => i !== index))}>Adayı kaldır</button>}
          </fieldset>
        ))}
        <div className="vb-dialog-actions">
          {(mode === "voice" || mode === "photo") && <button type="button" className="button secondary" disabled={busy || scanning} onClick={() => setDrafts((items) => [...items, { ...blankProduct(), image: photo || undefined }])}><Plus size={18} aria-hidden="true" /> Elle ürün ekle</button>}
          {drafts.length > 0 && <button className="button primary" type="submit" disabled={busy || scanning || !drafts.some((draft) => draft.selected)}>{busy ? "Kaydediliyor…" : "Seçili ürünleri kaydet"} <Check size={18} aria-hidden="true" /></button>}
        </div>
      </form>
    </Dialog>
  );
}
