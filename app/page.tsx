"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

type Hunt = {
  id: string;
  title: string;
  area: string;
  clue: string;
  description: string;
  creator: string;
  createdAt: string;
  foundBy: string | null;
  image: string | null;
};

const STORAGE_KEY = "triple-trouble-hunts-v1";
const NAME_KEY = "triple-trouble-name-v1";
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1000;

const starterHunts: Hunt[] = [
  {
    id: "starter-1",
    title: "Номын жижиг сюрприз",
    area: "Сүхбаатар дүүрэг",
    clue: "Номын хуудас эргэх чимээ ойрхон. Нээлттэй, хүн бүр орж болдог газрын гаднах суух хэсгийг ажиглаарай.",
    description: "Жижиг дэвтэр, наалттай багц.",
    creator: "Төслийн баг",
    createdAt: "2026-12-01T10:00:00.000Z",
    foundBy: null,
    image: null,
  },
  {
    id: "starter-2",
    title: "Өнгөтэй өдөр",
    area: "Хан-Уул дүүрэг",
    clue: "Ногоон байгууламж, тайван алхалт хоёр нийлдэг нийтийн орчныг хайгаарай.",
    description: "Өнгийн харандаа, жижиг тэмдэглэлийн дэвтэр.",
    creator: "Хотын найз",
    createdAt: "2026-11-25T10:00:00.000Z",
    foundBy: null,
    image: null,
  },
  {
    id: "starter-3",
    title: "Дулаахан мэндчилгээ",
    area: "Баянзүрх дүүрэг",
    clue: "Олон хүн зорчдог төв талбайн ойролцоо, зөвхөн нийтийн эзэмшлийн хэсгийг ажигла.",
    description: "Гар хийцийн ил захидал.",
    creator: "Нууц найз",
    createdAt: "2026-11-10T10:00:00.000Z",
    foundBy: "Азтай ологч",
    image: null,
  },
];

const steps = [
  {
    number: "01",
    title: "Бэлгээ нууж, сэжүүр бич",
    description:
      "Нийтийн эзэмшлийн аюулгүй газрыг сонгоод дүүрэг, ерөнхий сэжүүр, зургийг оруул.",
  },
  {
    number: "02",
    title: "Бусдын сэжүүрийг тайл",
    description:
      "Хотын хэсэг болон тайлбарыг ашиглан бусдын нуусан бэлгийг олоорой.",
  },
  {
    number: "03",
    title: "Олдсоныг тэмдэглэ",
    description:
      "Бэлгээ олбол пост дээр тэмдэглэж, дараагийн хүнд зам тавьж өг.",
  },
];

function isHunt(value: unknown): value is Hunt {
  if (typeof value !== "object" || value === null) return false;
  const hunt = value as Record<string, unknown>;
  return (
    typeof hunt.id === "string" &&
    typeof hunt.title === "string" &&
    typeof hunt.area === "string" &&
    typeof hunt.clue === "string" &&
    typeof hunt.description === "string" &&
    typeof hunt.creator === "string" &&
    typeof hunt.createdAt === "string" &&
    (hunt.foundBy === null || typeof hunt.foundBy === "string") &&
    (hunt.image === null || typeof hunt.image === "string")
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("mn-MN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Зургийг уншиж чадсангүй."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Зургийн файл буруу байна."));
      image.onload = () => {
        const scale = Math.min(
          1,
          MAX_IMAGE_DIMENSION / Math.max(image.width, image.height),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Зургийг боловсруулах боломжгүй байна."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.76));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [hunts, setHunts] = useState<Hunt[]>([]);
  const [nickname, setNickname] = useState("Зочин");
  const [filter, setFilter] = useState<"all" | "active" | "found">("active");
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedHunts = window.localStorage.getItem(STORAGE_KEY);
      if (savedHunts === null) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(starterHunts));
        setHunts(starterHunts);
      } else {
        const parsed: unknown = JSON.parse(savedHunts);
        if (!Array.isArray(parsed) || !parsed.every(isHunt)) {
          throw new Error("Хадгалсан эрлийн мэдээлэл буруу форматтай байна.");
        }
        setHunts(parsed);
      }

      const savedName = window.localStorage.getItem(NAME_KEY);
      if (savedName) setNickname(savedName);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Хадгалсан мэдээллийг уншихад алдаа гарлаа.",
      );
    } finally {
      setReady(true);
    }
  }, []);

  const visibleHunts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("mn");
    return hunts
      .filter((hunt) => {
        if (filter === "active" && hunt.foundBy) return false;
        if (filter === "found" && !hunt.foundBy) return false;
        return (
          !query ||
          [hunt.title, hunt.area, hunt.clue, hunt.creator]
            .join(" ")
            .toLocaleLowerCase("mn")
            .includes(query)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [filter, hunts, search]);

  function persistHunts(nextHunts: Hunt[]) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHunts));
      setHunts(nextHunts);
      setStorageError("");
      return true;
    } catch {
      setStorageError(
        "Мэдээллийг энэ хөтөчид хадгалж чадсангүй. Зургийг жижигрүүлээд дахин оролдоно уу.",
      );
      return false;
    }
  }

  function updateNickname(value: string) {
    const nextName = value.slice(0, 24);
    setNickname(nextName);
    try {
      window.localStorage.setItem(NAME_KEY, nextName);
    } catch {
      setStorageError("Нэрийг энэ хөтөчид хадгалж чадсангүй.");
    }
  }

  function openForm() {
    setShowForm(true);
    window.setTimeout(() => {
      document.getElementById("hunt-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  }

  function closeForm() {
    setShowForm(false);
    setFormError("");
    setImagePreview(null);
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setImagePreview(null);
    setFormError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Зөвхөн зургийн файл сонгоно уу.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setFormError("Зураг 4 MB-аас бага байх ёстой.");
      event.target.value = "";
      return;
    }
    try {
      setImagePreview(await resizeImage(file));
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Зургийг боловсруулахад алдаа гарлаа.",
      );
      event.target.value = "";
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const creator = nickname.trim();
    const title = String(formData.get("title") ?? "").trim();
    const area = String(formData.get("area") ?? "").trim();
    const clue = String(formData.get("clue") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();

    if (!creator || !title || !area || !clue || !description) {
      setFormError("Бүх шаардлагатай талбарыг бөглөнө үү.");
      return;
    }
    if (clue.length < 20) {
      setFormError("Сэжүүрээ дор хаяж 20 тэмдэгтээр тодорхой бичнэ үү.");
      return;
    }

    setSaving(true);
    const hunt: Hunt = {
      id: crypto.randomUUID(),
      title,
      area,
      clue,
      description,
      creator,
      createdAt: new Date().toISOString(),
      foundBy: null,
      image: imagePreview,
    };
    const saved = persistHunts([hunt, ...hunts]);
    setSaving(false);
    if (!saved) return;

    event.currentTarget.reset();
    setImagePreview(null);
    setShowForm(false);
    setFilter("active");
    setSearch("");
    document.getElementById("latest")?.scrollIntoView({ behavior: "smooth" });
  }

  function toggleFound(hunt: Hunt) {
    if (hunt.foundBy) return;
    const nextFoundBy = nickname.trim();
    if (!nextFoundBy) {
      setStorageError("Олдсон гэж тэмдэглэхийн өмнө хочоо оруулна уу.");
      return;
    }
    persistHunts(
      hunts.map((item) =>
        item.id === hunt.id ? { ...item, foundBy: nextFoundBy } : item,
      ),
    );
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </a>
        <nav className="nav-links" aria-label="Үндсэн цэс">
          <a href="#how-it-works">Яаж тоглох вэ?</a>
          <a href="#support">Биднийг дэмжих</a>
          <a className="nav-cta" href="#latest">
            Эрэл үзэх <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" />
            УЛААНБААТАР ДАХЬ НУУЦ ЭРЭЛ
          </div>
          <h1>
            Хотын хаа нэгтээ
            <br />
            <span>чамайг бэлэг</span>
            <br />
            хүлээж байна.
          </h1>
          <p className="hero-description">
            Улаанбаатарын найзууд бэлэг нууж, сэжүүрээ бусадтай хуваалцана.
            Өөрөө нуусан бэлгээ ч, бусдын бэлгийг ч олоод үзээрэй.
          </p>
          <div className="hero-actions">
            <a className="button button-dark" href="#latest">
              Сэжүүр үзэх <span aria-hidden="true">→</span>
            </a>
            <button
              className="button button-outline"
              onClick={openForm}
              type="button"
            >
              + Бэлэг нуух
            </button>
          </div>
          <div className="hero-note">
            <span aria-hidden="true">✳</span> Нийтийн, аюулгүй газрыг сонгоорой
          </div>
        </div>

        <div className="hero-art" aria-label="Хотын нууц эрлийн зураглал">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="city-card city-card-back">
            <span className="card-label">УЛААНБААТАР · ӨНӨӨДӨР</span>
            <div className="map-lines" />
          </div>
          <div className="gift">
            <div className="gift-ribbon gift-ribbon-vertical" />
            <div className="gift-ribbon gift-ribbon-horizontal" />
            <div className="gift-bow gift-bow-left" />
            <div className="gift-bow gift-bow-right" />
          </div>
          <div className="art-tag">
            <span className="tag-sparkle">✳</span>
            <span>
              <strong>Дараагийн бэлэг</strong>
              <small>чиний нуусан байж болно</small>
            </span>
          </div>
          <span className="art-caption">ХОТООР ДҮҮРЭН БОЛОМЖ</span>
        </div>
      </section>

      <section className="stats" aria-label="Triple Trouble-ийн тухай">
        <div className="stat">
          <span className="stat-number">{ready ? hunts.length : "—"}</span>
          <span className="stat-label">хуваалцсан бэлэг</span>
        </div>
        <div className="stat-divider" />
        <div className="stat">
          <span className="stat-number">1</span>
          <span className="stat-label">хот, хязгааргүй адал явдал</span>
        </div>
        <div className="stat-divider" />
        <div className="stat">
          <span className="stat-number">∞</span>
          <span className="stat-label">хамтдаа бүтээх боломж</span>
        </div>
      </section>

      <section className="latest section-wrap" id="latest">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ХОТЫН НУУЦ ЭРЛҮҮД</p>
            <h2>Сэжүүрээ сонго.</h2>
          </div>
          <button
            className="button button-dark add-hunt-button"
            onClick={() => (showForm ? closeForm() : openForm())}
            type="button"
          >
            + Бэлэг нуух
          </button>
        </div>

        <div className="board-tools">
          <div className="filter-tabs" aria-label="Эрэл шүүх">
            {([
              ["active", "Олоогүй"],
              ["found", "Олдсон"],
              ["all", "Бүгд"],
            ] as const).map(([value, label]) => (
              <button
                aria-pressed={filter === value}
                className={`filter-tab${filter === value ? " is-active" : ""}`}
                key={value}
                onClick={() => setFilter(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <input
            aria-label="Эрэл хайх"
            className="search-input"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Нэр, дүүрэг, сэжүүрээр хайх"
            value={search}
          />
        </div>

        {storageError && (
          <p className="form-message form-message-error" role="alert">
            {storageError}
          </p>
        )}

        <div className="nickname-row">
          <label htmlFor="nickname">Таны хоч</label>
          <input
            id="nickname"
            maxLength={24}
            onChange={(event) => updateNickname(event.target.value)}
            placeholder="Жишээ нь: Хотын найз"
            value={nickname}
          />
          <span>Энэ хочоор бэлэг нийтэлж, олдсоныг тэмдэглэнэ.</span>
        </div>

        {showForm && (
          <form className="hunt-form" id="hunt-form" onSubmit={handleSubmit}>
            <div className="form-heading">
              <div>
                <p className="eyebrow">ШИНЭ ЭРЭЛ</p>
                <h3>Бэлгээ хуваалцах</h3>
              </div>
              <button
                aria-label="Форм хаах"
                className="close-button"
                onClick={closeForm}
                type="button"
              >
                ×
              </button>
            </div>
            <div className="form-grid">
              <label>
                Бэлгийн нэр
                <input
                  autoComplete="off"
                  maxLength={60}
                  name="title"
                  placeholder="Жижиг сюрприз"
                  required
                />
              </label>
              <label>
                Дүүрэг / ерөнхий хэсэг
                <input
                  autoComplete="off"
                  maxLength={60}
                  name="area"
                  placeholder="Жишээ нь: Сүхбаатар дүүрэг"
                  required
                />
              </label>
              <label className="form-field-full">
                Сэжүүр
                <textarea
                  maxLength={400}
                  minLength={20}
                  name="clue"
                  placeholder="Олоход нь туслах сэжүүрээ бич. Гэрийн хаяг, яг координат бүү оруул."
                  required
                  rows={3}
                />
              </label>
              <label className="form-field-full">
                Бэлгийн тухай
                <input
                  maxLength={100}
                  name="description"
                  placeholder="Жишээ нь: Жижиг дэвтэр, наалттай багц"
                  required
                />
              </label>
              <label className="form-field-full upload-field">
                Зураг (заавал биш, 4 MB хүртэл)
                <input
                  accept="image/*"
                  onChange={handleImageChange}
                  type="file"
                />
              </label>
              {imagePreview && (
                <img
                  alt="Оруулах бэлгийн зургийн урьдчилсан харагдац"
                  className="form-image-preview"
                  src={imagePreview}
                />
              )}
            </div>
            <p className="safety-notice">
              Зөвхөн олон нийтэд нээлттэй, аюулгүй газар нуу. Хувийн эзэмшил,
              замын зорчих хэсэг, аюултай эсвэл хамгаалалттай газар бүү ашигла.
              Гэрийн хаяг, нарийн координат, хүний хувийн мэдээллийг нийтэлж
              болохгүй.
            </p>
            {formError && (
              <p className="form-message form-message-error" role="alert">
                {formError}
              </p>
            )}
            <button className="button button-dark submit-button" disabled={saving} type="submit">
              {saving ? "Нийтэлж байна…" : "Сэжүүр нийтлэх"}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        )}

        {!ready ? (
          <p className="loading-note">Эрэл ачаалж байна…</p>
        ) : visibleHunts.length > 0 ? (
          <div className="hunt-grid">
            {visibleHunts.map((hunt) => (
              <article className={`hunt-card${hunt.foundBy ? " is-found" : ""}`} key={hunt.id}>
                {hunt.image ? (
                  // User-provided images are stored locally for this browser demo.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="hunt-image" src={hunt.image} alt={`${hunt.title} бэлгийн зураг`} />
                ) : (
                  <div className="hunt-image hunt-image-placeholder" aria-hidden="true">
                    <span>✳</span>
                    <small>НУУЦ БЭЛЭГ</small>
                  </div>
                )}
                <div className="hunt-card-body">
                  <div className="hunt-meta">
                    <span className="area-pill">{hunt.area}</span>
                    <span className={`status-pill${hunt.foundBy ? " found" : ""}`}>
                      {hunt.foundBy ? "ОЛДСОН" : "НУУЦЛАГДСАН"}
                    </span>
                  </div>
                  <h3>{hunt.title}</h3>
                  <p className="hunt-clue">{hunt.clue}</p>
                  <p className="hunt-description">{hunt.description}</p>
                  <div className="hunt-card-footer">
                    <span>
                      {hunt.creator} · {formatDate(hunt.createdAt)}
                    </span>
                    <button
                      className={`found-button${hunt.foundBy ? " found-button-done" : ""}`}
                      disabled={Boolean(hunt.foundBy)}
                      onClick={() => toggleFound(hunt)}
                      type="button"
                    >
                      {hunt.foundBy ? `Олсон: ${hunt.foundBy}` : "Би оллоо!"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">✳</span>
            <h3>Энд одоохондоо эрэл алга.</h3>
            <p>Эхний бэлгийг чи нууж, сэжүүрээ бусадтай хуваалцаарай.</p>
            <button className="button button-dark" onClick={openForm} type="button">
              + Бэлэг нуух
            </button>
          </div>
        )}
      </section>

      <section className="how section-wrap" id="how-it-works">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ЭНГИЙНХЭН, СОНИРХОЛТОЙ</p>
            <h2>Тоглоом гурван алхамтай.</h2>
          </div>
          <p className="section-aside">
            Сайн сэжүүр, хотын жижиг адал явдал,
            <br />
            азтай нэгэн ологч.
          </p>
        </div>
        <div className="steps">
          {steps.map((step) => (
            <article className="step" key={step.number}>
              <span className="step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="support" id="support">
        <div className="support-copy">
          <p className="eyebrow">ЖИЖИГ БЭЛЭГ, ТОМ ИНЭЭМСЭГЛЭЛ</p>
          <h2>Дараагийн бэлгийг хамтдаа томруулъя.</h2>
          <p>
            Төслийг дэмжсэн хандив бүр дараагийн бэлгийг илүү онцгой болгож,
            эрлийг цааш үргэлжлүүлэхэд тусална.
          </p>
          <span className="support-note">
            Хандивын төлбөрийг холбохоос өмнө бодит төлбөрийн үйлчилгээ сонгоно.
          </span>
        </div>
        <div className="support-stamp" aria-hidden="true">
          <span>ХАМТДАА</span>
          <strong>+</strong>
          <span>ИЛҮҮ ТОМ</span>
        </div>
      </section>

      <footer className="footer">
        <a className="brand" href="#" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </a>
        <p>Хотын өдөр тутмын амьдралд жаахан ид шид нэмье.</p>
        <span className="footer-location">УЛААНБААТАР, МОНГОЛ</span>
      </footer>
    </main>
  );
}
