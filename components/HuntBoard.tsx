"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import NextImage from "next/image";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { fetchHunts, type Hunt } from "@/lib/supabase/hunts";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1000;

const reportReasons = [
  { value: "unsafe_location", label: "Аюултай байршил" },
  { value: "private_information", label: "Хувийн мэдээлэл" },
  { value: "inappropriate", label: "Зохисгүй агуулга" },
  { value: "other", label: "Бусад" },
] as const;

type HuntReportReason = (typeof reportReasons)[number]["value"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("mn-MN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function getHuntMapPosition(hunt: Hunt) {
  const area = hunt.area.toLocaleLowerCase("mn");
  const districts: [string[], number, number][] = [
    [["гандан", "gandan"], 40, 50],
    [["сүхбаатар", "сбд"], 49, 39],
    [["чингэлтэй", "чд"], 42, 30],
    [["баянзүрх", "бзд", "13-р хороолол"], 66, 48],
    [["баянгол", "бгд", "3,4 хороолол"], 35, 54],
    [["хан-уул", "хан уул", "худ", "зайсан"], 48, 73],
    [["сонгинохайрхан", "схд"], 22, 46],
    [["налайх"], 83, 68],
    [["багануур"], 92, 48],
    [["багахангай"], 78, 82],
    [["хотын төв", "төв"], 50, 49],
    [["энхтайван"], 50, 55],
  ];
  const district = districts.find(([names]) =>
    names.some((name) => area.includes(name)),
  );
  const baseX = district?.[1] ?? 51;
  const baseY = district?.[2] ?? 51;
  const seed = [...hunt.id].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    7,
  );
  const isGandan = area.includes("гандан") || area.includes("gandan");
  const offsetX = isGandan ? 0 : (seed % 7) - 3;
  const offsetY = isGandan ? 0 : (Math.floor(seed / 7) % 7) - 3;

  return {
    x: Math.max(12, Math.min(92, baseX + offsetX)),
    y: Math.max(15, Math.min(85, baseY + offsetY)),
  };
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

export default function HuntBoard() {
  const [supabase, setSupabase] =
    useState<SupabaseClient<Database> | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [hunts, setHunts] = useState<Hunt[]>([]);
  const [selectedMapHunt, setSelectedMapHunt] = useState<Hunt | "demo" | null>(
    null,
  );
  const mapDialogRef = useRef<HTMLDialogElement>(null);
  const [nickname, setNickname] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "found">("active");
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [feedError, setFeedError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [savedNickname, setSavedNickname] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [reportingHuntId, setReportingHuntId] = useState<string | null>(null);
  const [reportReason, setReportReason] =
    useState<HuntReportReason>("unsafe_location");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportedHunts, setReportedHunts] = useState<Set<string>>(
    () => new Set(),
  );
  const [reportMessages, setReportMessages] = useState<
    Record<string, { type: "success" | "error"; text: string }>
  >({});

  useEffect(() => {
    let active = true;
    let client: SupabaseClient<Database>;
    try {
      client = getSupabaseBrowserClient();
      setSupabase(client);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Supabase тохиргоог уншиж чадсангүй.",
      );
      setReady(true);
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) {
        const nextUser = session?.user ?? null;
        setUser((currentUser) =>
          currentUser?.id === nextUser?.id ? currentUser : nextUser,
        );
      }
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setStorageError(`Нэвтрэлтийн төлөвийг шалгаж чадсангүй: ${error.message}`);
          return;
        }
        const nextUser = data.session?.user ?? null;
        setUser((currentUser) =>
          currentUser?.id === nextUser?.id ? currentUser : nextUser,
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setStorageError(
            error instanceof Error
              ? error.message
              : "Нэвтрэлтийн төлөвийг шалгаж чадсангүй.",
          );
        }
      });

    void fetchHunts(client)
      .then((loadedHunts) => {
        if (active) setHunts(loadedHunts);
      })
      .catch((error: unknown) => {
        if (active) {
          setFeedError(
            error instanceof Error
              ? error.message
              : "Эрлийг ачаалж чадсангүй.",
          );
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const dialog = mapDialogRef.current;
    if (!dialog) return;
    if (selectedMapHunt && !dialog.open) {
      dialog.showModal();
    } else if (!selectedMapHunt && dialog.open) {
      dialog.close();
    }
  }, [selectedMapHunt]);

  const userId = user?.id;

  useEffect(() => {
    if (!supabase || !userId) {
      setNickname("");
      return;
    }

    let active = true;
    void supabase
      .from("profiles")
      .select("nickname")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setStorageError(`Хочийг ачаалж чадсангүй: ${error.message}`);
          return;
        }
        setNickname(data.nickname);
        setSavedNickname(data.nickname);
      }, (error: unknown) => {
        if (!active) return;
        setStorageError(
          error instanceof Error
            ? `Хочийг ачаалж чадсангүй: ${error.message}`
            : "Хочийг ачаалж чадсангүй.",
        );
      });

    return () => {
      active = false;
    };
  }, [supabase, userId]);

  const visibleHunts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("mn");
    return hunts
      .filter((hunt) => {
        if (filter === "active" && hunt.status !== "active") return false;
        if (filter === "found" && hunt.status !== "claimed") return false;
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

  async function refreshHunts() {
    if (!supabase) return;
    setReady(false);
    setFeedError("");
    try {
      setHunts(await fetchHunts(supabase));
      setStorageError("");
    } catch (error) {
      setFeedError(
        error instanceof Error ? error.message : "Эрлийг ачаалж чадсангүй.",
      );
    } finally {
      setReady(true);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setStorageError(`Системээс гарч чадсангүй: ${error.message}`);
    } catch (error) {
      setStorageError(
        error instanceof Error ? error.message : "Системээс гарч чадсангүй.",
      );
    }
  }

  async function saveNickname() {
    if (!supabase || !user) return;
    const requestedNickname = nickname.trim();
    if (requestedNickname.length < 2 || requestedNickname.length > 24) {
      setStorageError("Хоч 2-24 тэмдэгт байх ёстой.");
      return;
    }

    setProfileSaving(true);
    setStorageError("");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ nickname: requestedNickname })
        .eq("id", user.id);
      if (error) throw new Error(error.message);
      setNickname(requestedNickname);
      setSavedNickname(requestedNickname);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? `Хочийг хадгалж чадсангүй: ${error.message}`
          : "Хочийг хадгалж чадсангүй.",
      );
    } finally {
      setProfileSaving(false);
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const form = event.currentTarget;
    if (!supabase || !user) {
      setFormError("Бэлэг нийтлэхийн өмнө имэйлээр нэвтэрнэ үү.");
      return;
    }

    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "").trim();
    const area = String(formData.get("area") ?? "").trim();
    const clue = String(formData.get("clue") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();

    if (!nickname.trim() || !title || !area || !clue || !description) {
      setFormError("Бүх шаардлагатай талбарыг бөглөнө үү.");
      return;
    }
    if (clue.length < 20) {
      setFormError("Сэжүүрээ дор хаяж 20 тэмдэгтээр тодорхой бичнэ үү.");
      return;
    }

    setSaving(true);
    let uploadedImagePath: string | null = null;
    try {
      if (imagePreview) {
        const imageBlob = await (await fetch(imagePreview)).blob();
        if (imageBlob.size > MAX_IMAGE_SIZE) {
          throw new Error("Боловсруулсан зураг 4 MB-аас их байна.");
        }

        const imagePath = `${user.id}/${crypto.randomUUID()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from("hunt-images")
          .upload(imagePath, imageBlob, {
            contentType: "image/jpeg",
            upsert: false,
          });
        if (uploadError) {
          throw new Error(`Зургийг хадгалж чадсангүй: ${uploadError.message}`);
        }
        uploadedImagePath = imagePath;
      }

      const { error } = await supabase.from("hunts").insert({
        creator_id: user.id,
        title,
        district: area,
        clue,
        description,
        image_path: uploadedImagePath,
      });
      if (error) throw new Error(`Бэлэг нийтэлж чадсангүй: ${error.message}`);

      form.reset();
      setImagePreview(null);
      setShowForm(false);
      setFilter("active");
      setSearch("");
      await refreshHunts();
      document.getElementById("latest")?.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      if (uploadedImagePath) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("hunt-images")
            .remove([uploadedImagePath]);
          if (cleanupError) {
            console.error(
              "Uploaded image cleanup failed:",
              cleanupError.message,
            );
          }
        } catch (cleanupError) {
          console.error("Uploaded image cleanup failed:", cleanupError);
        }
      }
      setFormError(
        error instanceof Error ? error.message : "Бэлэг нийтэлж чадсангүй.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function claimHunt(hunt: Hunt) {
    if (!supabase || !user) {
      setStorageError("Бэлэг олдсоныг тэмдэглэхийн өмнө нэвтэрнэ үү.");
      return;
    }
    if (hunt.creatorId === user.id) {
      setStorageError("Өөрийн нуусан бэлгийг өөрөө олдсон гэж тэмдэглэх боломжгүй.");
      return;
    }
    if (hunt.status !== "active") return;

    setStorageError("");
    const { error } = await supabase.from("hunt_claims").insert({
      hunt_id: hunt.id,
      finder_id: user.id,
    });
    if (error) {
      setStorageError(
        error.code === "23505"
          ? "Энэ бэлгийг өөр хүн аль хэдийн олсон байна."
          : `Олдсоныг тэмдэглэж чадсангүй: ${error.message}`,
      );
      await refreshHunts();
      return;
    }
    await refreshHunts();
  }

  async function submitReport(
    event: FormEvent<HTMLFormElement>,
    hunt: Hunt,
  ) {
    event.preventDefault();
    if (!supabase || !user) {
      setReportMessages((current) => ({
        ...current,
        [hunt.id]: {
          type: "error",
          text: "Мэдээлэхийн өмнө имэйлээр нэвтэрнэ үү.",
        },
      }));
      return;
    }

    setReportSubmitting(true);
    setReportMessages((current) => {
      const next = { ...current };
      delete next[hunt.id];
      return next;
    });
    try {
      const { error } = await supabase.from("hunt_reports").insert({
        hunt_id: hunt.id,
        reporter_id: user.id,
        reason: reportReason,
        details: reportDetails.trim() || null,
      });
      if (error) {
        if (error.code === "23505") {
          setReportedHunts((current) => new Set(current).add(hunt.id));
          setReportMessages((current) => ({
            ...current,
            [hunt.id]: {
              type: "success",
              text: "Та энэ эрлийг өмнө нь мэдээлсэн байна.",
            },
          }));
          setReportingHuntId(null);
          return;
        }
        throw new Error(error.message);
      }

      setReportedHunts((current) => new Set(current).add(hunt.id));
      setReportMessages((current) => ({
        ...current,
        [hunt.id]: {
          type: "success",
          text: "Мэдээллийг хүлээн авлаа. Баярлалаа.",
        },
      }));
      setReportingHuntId(null);
      setReportDetails("");
    } catch (error) {
      setReportMessages((current) => ({
        ...current,
        [hunt.id]: {
          type: "error",
          text:
            error instanceof Error
              ? `Мэдээлэл илгээж чадсангүй: ${error.message}`
              : "Мэдээлэл илгээж чадсангүй.",
        },
      }));
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <main className="hunt-page">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </Link>
        <nav className="nav-links" aria-label="Үндсэн цэс">
          <Link href="/">Нүүр</Link>
          {!user && (
            <Link className="nav-cta" href="/#account">
              Нэвтрэх
            </Link>
          )}
          <a className="nav-cta" href="#latest">
            Эрэл үзэх <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <section className="latest section-wrap" id="latest">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ХОТЫН НУУЦ ЭРЛҮҮД</p>
            <h1>Сэжүүрээ сонго.</h1>
            <p className="board-intro">
              Хотын нууц бэлгүүдийг сэжүүрээр нь хайж, олсон бол тэмдэглээрэй.
            </p>
          </div>
          {user ? (
            <button
              className="button button-dark add-hunt-button"
              onClick={() => (showForm ? closeForm() : openForm())}
              type="button"
            >
              {showForm ? "Форм хаах" : "+ Бэлэг нуух"}
            </button>
          ) : (
            <Link className="button button-dark add-hunt-button" href="/#account">
              Нэвтэрч бэлэг нуух
            </Link>
          )}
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

        {user ? (
          <div className="nickname-row">
            <label htmlFor="nickname">Таны хоч</label>
            <input
              id="nickname"
              maxLength={24}
              minLength={2}
              onChange={(event) => setNickname(event.target.value.slice(0, 24))}
              placeholder="Жишээ нь: Хотын найз"
              value={nickname}
            />
            <button
              className="found-button"
              disabled={profileSaving || nickname.trim() === savedNickname}
              onClick={saveNickname}
              type="button"
            >
              {profileSaving ? "Хадгалж байна…" : "Хоч хадгалах"}
            </button>
            <span>{user.email} · Нэвтэрсэн</span>
            <button className="text-button" onClick={handleSignOut} type="button">
              Гарах
            </button>
          </div>
        ) : (
          <div className="account-prompt">
            <p>Бэлэг нийтлэх эсвэл олдсоныг тэмдэглэхийн тулд нэвтэрнэ үү.</p>
            <Link className="button button-dark" href="/#account">
              Нэвтрэх / бүртгүүлэх <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

        {showForm && user && (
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
                <NextImage
                  alt="Оруулах бэлгийн зургийн урьдчилсан харагдац"
                  className="form-image-preview"
                  height={1000}
                  src={imagePreview}
                  unoptimized
                  width={1000}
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
        ) : feedError ? (
          <div className="empty-state" role="alert">
            <span aria-hidden="true">!</span>
            <h3>Эрлүүд ачаалж чадсангүй.</h3>
            <p>{feedError}</p>
            <button
              className="button button-dark"
              onClick={refreshHunts}
              type="button"
            >
              Дахин оролдох
            </button>
          </div>
        ) : (
          <>
            <section className="hunt-map-panel" aria-labelledby="hunt-map-title">
              <div className="hunt-map-heading">
                <div>
                  <p className="eyebrow">УЛААНБААТАР · ЕРӨНХИЙ БҮС</p>
                  <h2 id="hunt-map-title">Газрын зураг дээрээс эрлээ сонго.</h2>
                </div>
                <p>Pin дээр дарахад бэлгийн зураг, сэжүүр харагдана.</p>
              </div>
              <div className="ub-hunt-map">
                <svg
                  aria-hidden="true"
                  className="ub-hunt-map-art"
                  fill="none"
                  preserveAspectRatio="xMidYMid meet"
                  viewBox="0 0 1000 480"
                >
                  <defs>
                    <linearGradient id="hunt-map-blue-tower" x1="0" x2="1" y1="0" y2="1">
                      <stop stopColor="#278bff" />
                      <stop offset="1" stopColor="#0753b7" />
                    </linearGradient>
                    <linearGradient id="hunt-map-tower-side" x1="0" x2="1">
                      <stop stopColor="#0d3a79" />
                      <stop offset="1" stopColor="#061d43" />
                    </linearGradient>
                    <linearGradient id="hunt-map-dark-tower" x1="0" x2="1" y1="0" y2="1">
                      <stop stopColor="#183a61" />
                      <stop offset="1" stopColor="#07172e" />
                    </linearGradient>
                    <filter height="160%" id="hunt-map-building-glow" width="160%" x="-30%" y="-30%">
                      <feDropShadow dx="0" dy="8" floodColor="#168dff" floodOpacity=".42" stdDeviation="10" />
                    </filter>
                  </defs>
                  <path
                    className="ub-map-district"
                    d="m93 174 95-95 146 12 70 88-19 104-122 45-132-42Zm257 5 78-70 132 14 46 83-62 91-125-4-65-58Zm-159 116 118-36 125 48 19 96-121 26-119-43Zm253-15 115-74 133 25 62 89-92 82-128-32Zm205-188 104 18 42 94-81 48-86-53Zm-545 22 17-70 103-24 72 56-46 61-89-6Zm314 279 119-13 68 64-84 47-105-24Zm364-204 78 21 29 86-69 27-58-51Z"
                  />
                  <path
                    className="ub-map-park"
                    d="m281 149 31-20 36 18-7 39-41 12-27-21Zm283 104 42-19 32 25-16 38-42 5-27-23Zm-203 144 36-16 40 22-12 37-45 3-27-22Z"
                  />
                  <path
                    className="ub-map-road"
                    d="M56 228 253 170l192 31 182-53 275 72M122 331l169-54 167 41 181-58 215 31M204 49l52 115-21 124 69 151m167-363 28 99-26 133 44 135m190-409-58 135 54 100-31 160M64 391l210-118 157-72 152-53 214-80"
                  />
                  <path
                    className="ub-map-river"
                    d="M37 361c104-72 160-40 237-88s109-23 181-4 108 18 174-31 139-22 246-98"
                  />
                  <g className="ub-map-skyline" filter="url(#hunt-map-building-glow)">
                    <path d="M621 318V151c0-20 13-34 31-44l40-19v230Z" fill="url(#hunt-map-blue-tower)" stroke="#74e5ff" strokeWidth="3" />
                    <path d="m692 88 20 12v218h-20Z" fill="url(#hunt-map-tower-side)" stroke="#4fc9ff" strokeWidth="2" />
                    <path d="M630 158h61M628 178h63M628 199h63M628 220h63M628 241h63M628 262h63M628 283h63M641 126v185M663 115v196" stroke="#8beaff" strokeOpacity=".78" strokeWidth="3" />
                    <path d="M757 318V163h55v155Z" fill="url(#hunt-map-dark-tower)" stroke="#54cfff" strokeWidth="3" />
                    <path d="m812 163 14 10v145h-14Z" fill="#061327" stroke="#368de0" strokeWidth="2" />
                    <path d="M751 163h68M759 184h53M759 205h53M759 226h53M759 247h53M759 268h53M759 289h53M774 176v136M795 176v136" stroke="#67d5ff" strokeOpacity=".78" strokeWidth="3" />
                    <path d="M609 319h228M616 325h207" stroke="#75eaff" strokeLinecap="round" strokeOpacity=".8" strokeWidth="3" />
                    <path d="M715 87v-22m-8 9h16m122 97v-19m-7 7h14" stroke="#a2f1ff" strokeLinecap="round" strokeWidth="3" />
                  </g>
                  <g className="ub-map-landmark-labels">
                    <text x="605" y="350">BLUE SKY</text>
                    <text x="748" y="350">SHANGRI-LA</text>
                  </g>
                  <path className="ub-map-center-ring" d="M500 223a91 91 0 1 0 0-182 91 91 0 0 0 0 182Z" />
                  <g className="ub-map-labels">
                    <text x="116" y="130">ЧИНГЭЛТЭЙ</text>
                    <text x="379" y="135">СҮХБААТАР</text>
                    <text x="617" y="180">БАЯНЗҮРХ</text>
                    <text x="248" y="356">БАЯНГОЛ</text>
                    <text x="527" y="352">ХАН-УУЛ</text>
                    <text x="125" y="269">СОНГИНОХАЙРХАН</text>
                    <text className="ub-map-city-label" x="431" y="239">УЛААНБААТАР</text>
                    <text className="ub-map-river-label" x="789" y="389">ТУУЛ ГОЛ</text>
                  </g>
                  <path className="ub-map-border" d="M32 155 112 57l147-30 115 45 89-32 174 36 92-47 151 38 86 103 3 107-67 91-152 61-161 5-144 20-158-37-151-20-67-82Z" />
                </svg>
                <div className="ub-map-compass" aria-hidden="true">N <span>↑</span></div>
                <button
                  aria-label="Гандангийн жишээ бэлгийг харах"
                  className="ub-map-pin ub-map-pin-demo"
                  onClick={() => setSelectedMapHunt("demo")}
                  style={{ left: "40%", top: "50%" }}
                  type="button"
                >
                  <span className="ub-map-pin-icon" aria-hidden="true">✦</span>
                  <span className="ub-map-pin-label">ГАНДАН · ЖИШЭЭ</span>
                </button>
                {visibleHunts.map((hunt) => {
                  const position = getHuntMapPosition(hunt);
                  return (
                    <button
                      aria-label={`${hunt.area} — ${hunt.title}: бэлгийн зургийг харах`}
                      className={`ub-map-pin${hunt.status === "claimed" ? " is-found" : ""}`}
                      key={hunt.id}
                      onClick={() => setSelectedMapHunt(hunt)}
                      style={{
                        left: `${position.x}%`,
                        top: `${position.y}%`,
                      }}
                      type="button"
                    >
                      <span className="ub-map-pin-icon" aria-hidden="true">✳</span>
                      <span className="ub-map-pin-label">{hunt.area}</span>
                    </button>
                  );
                })}
                <div className="ub-map-legend">
                  <span><i className="demo-key" /> Жишээ</span>
                  <span><i /> Нууц эрэл</span>
                  <span><i className="found-key" /> Олдсон</span>
                </div>
              </div>
              <p className="ub-map-safety">
                Газрын зураг зөвхөн дүүрэг, ерөнхий хэсгийг харуулна. Яг нуусан цэгийг сэжүүрээр хайгаарай.
              </p>
            </section>
            <dialog
              aria-labelledby="map-hunt-dialog-title"
              className="hunt-map-dialog"
              onClose={() => setSelectedMapHunt(null)}
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setSelectedMapHunt(null);
                }
              }}
              ref={mapDialogRef}
            >
              {selectedMapHunt === "demo" && (
                <article className="hunt-map-dialog-card">
                  <button
                    aria-label="Хаах"
                    autoFocus
                    className="hunt-map-dialog-close"
                    onClick={() => setSelectedMapHunt(null)}
                    type="button"
                  >
                    ×
                  </button>
                  <svg
                    aria-label="Туузтай улаан хайрцагтай жишээ бэлгийн зураг"
                    className="hunt-map-dialog-image hunt-map-demo-art"
                    fill="none"
                    role="img"
                    viewBox="0 0 900 500"
                  >
                    <defs>
                      <linearGradient id="demo-sky" x1="0" x2="1" y1="0" y2="1">
                        <stop stopColor="#123a66" />
                        <stop offset="1" stopColor="#07172e" />
                      </linearGradient>
                      <linearGradient id="demo-box" x1="0" x2="1" y1="0" y2="1">
                        <stop stopColor="#ff9370" />
                        <stop offset="0.62" stopColor="#e34850" />
                        <stop offset="1" stopColor="#99254d" />
                      </linearGradient>
                      <linearGradient id="demo-ribbon" x1="0" x2="1">
                        <stop stopColor="#6be1ff" />
                        <stop offset="0.5" stopColor="#d0fbff" />
                        <stop offset="1" stopColor="#41bfff" />
                      </linearGradient>
                      <filter height="160%" id="demo-shadow" width="160%" x="-30%" y="-30%">
                        <feDropShadow dx="0" dy="20" floodColor="#020b1e" floodOpacity=".65" stdDeviation="18" />
                      </filter>
                    </defs>
                    <path d="M0 0h900v500H0z" fill="url(#demo-sky)" />
                    <path d="M0 68h900M0 432h900" stroke="#61d9ff" strokeOpacity=".35" />
                    <path d="M0 78h900M0 422h900" stroke="#f4dc9e" strokeOpacity=".6" strokeWidth="4" />
                    <circle cx="450" cy="248" r="190" stroke="#6ad9ff" strokeOpacity=".16" />
                    <circle cx="450" cy="248" r="145" stroke="#6ad9ff" strokeDasharray="5 11" strokeOpacity=".45" />
                    <path d="m88 333 182-90 111 19m173 9 170-86" stroke="#64ddff" strokeDasharray="7 12" strokeLinecap="round" strokeWidth="4" />
                    <path d="m201 122 42-4m-21-21v43m477 217 42-4m-21-21v43" stroke="#c9f8ff" strokeLinecap="round" strokeWidth="4" />
                    <g filter="url(#demo-shadow)" transform="translate(331 147)">
                      <path d="M41 66h172l48 32v170H41z" fill="url(#demo-box)" stroke="#ffb394" strokeWidth="3" />
                      <path d="m213 66 48 32v170l-48-32z" fill="#9b264d" stroke="#ffb394" strokeWidth="3" />
                      <path d="M41 66h172v38H41z" fill="#ffb28e" stroke="#ffd0ad" strokeWidth="3" />
                      <path d="M108 66h42v202h-42zM41 78h220v32H41z" fill="url(#demo-ribbon)" />
                      <path d="M108 66h42v202h-42zM41 78h220v32H41z" stroke="#d7fbff" strokeOpacity=".85" strokeWidth="2" />
                      <path d="M115 65c-48-26-27-62 0-34 25-32 48 8 0 34Zm29 0c49-26 28-62 1-34-25-32-48 8-1 34Z" fill="#8deaff" stroke="#e0fcff" strokeWidth="5" />
                      <path d="M73 144h35m42 0h73" stroke="#ffd9bc" strokeLinecap="round" strokeOpacity=".7" strokeWidth="5" />
                    </g>
                    <g fill="#d3f36b">
                      <path d="m184 191 6 14 14 6-14 6-6 14-6-14-14-6 14-6 6-14Zm529 12 4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10Z" />
                    </g>
                    <text fill="#c6f5ff" fontFamily="sans-serif" fontSize="16" fontWeight="700" letterSpacing="4" x="48" y="46">TRIPLE TROUBLE · ЖИШЭЭ</text>
                    <text fill="#d3f36b" fontFamily="sans-serif" fontSize="14" fontWeight="700" letterSpacing="3" x="48" y="468">ГАНДАНГИЙН ҮҮД · ЗОХИОМОЛ ЭРЭЛ</text>
                  </svg>
                  <div className="hunt-map-dialog-copy">
                    <p className="eyebrow">ЖИШЭЭ · ГАНДАНГИЙН ҮҮД</p>
                    <h2 id="map-hunt-dialog-title">Жижигхэн нууц бэлэг</h2>
                    <p>Туузтай хайрцагт хийсэн өхөөрдөм сюрприз.</p>
                    <blockquote>“Сүмийн үүдийг хүндэтгэн, олон нийтэд нээлттэй хэсгийн ойролцоох аюулгүй цэгийг ажиглаарай.”</blockquote>
                    <small>Энэ бол зөвхөн зохиомол жишээ. Бодит бэлэг болон яг байршил биш.</small>
                  </div>
                </article>
              )}
              {selectedMapHunt && selectedMapHunt !== "demo" && (
                <article className="hunt-map-dialog-card">
                  <button
                    aria-label="Хаах"
                    autoFocus
                    className="hunt-map-dialog-close"
                    onClick={() => setSelectedMapHunt(null)}
                    type="button"
                  >
                    ×
                  </button>
                  {selectedMapHunt.image ? (
                    <NextImage
                      alt={`${selectedMapHunt.title} бэлгийн зураг`}
                      className="hunt-map-dialog-image"
                      height={700}
                      src={selectedMapHunt.image}
                      unoptimized
                      width={900}
                    />
                  ) : (
                    <div className="hunt-map-dialog-placeholder">
                      <span aria-hidden="true">✳</span>
                      <small>ЗУРАГ ОРУУЛААГҮЙ</small>
                    </div>
                  )}
                  <div className="hunt-map-dialog-copy">
                    <p className="eyebrow">{selectedMapHunt.area} · {selectedMapHunt.status === "claimed" ? "ОЛДСОН" : "НУУЦ ЭРЭЛ"}</p>
                    <h2 id="map-hunt-dialog-title">{selectedMapHunt.title}</h2>
                    <p>{selectedMapHunt.description}</p>
                    <blockquote>{selectedMapHunt.clue}</blockquote>
                    <small>Байршил ерөнхий бүсээр тэмдэглэгдсэн. Нарийн цэгийг сэжүүрээр олоорой.</small>
                  </div>
                </article>
              )}
            </dialog>
            <div className="hunt-grid">
              {visibleHunts.map((hunt) => (
              <article className={`hunt-card${hunt.status !== "active" ? " is-found" : ""}`} key={hunt.id}>
                {hunt.image ? (
                  <NextImage
                    alt={`${hunt.title} бэлгийн зураг`}
                    className="hunt-image"
                    height={1000}
                    src={hunt.image}
                    unoptimized
                    width={1000}
                  />
                ) : (
                  <div className="hunt-image hunt-image-placeholder" aria-hidden="true">
                    <span>✳</span>
                    <small>НУУЦ БЭЛЭГ</small>
                  </div>
                )}
                <div className="hunt-card-body">
                  <div className="hunt-meta">
                    <span className="area-pill">{hunt.area}</span>
                    <span className={`status-pill${hunt.status !== "active" ? " found" : ""}`}>
                      {hunt.status === "claimed"
                        ? "ОЛДСОН"
                        : hunt.status === "hidden"
                          ? "НУУСАН"
                          : "НУУЦЛАГДСАН"}
                    </span>
                  </div>
                  <h3>{hunt.title}</h3>
                  <p className="hunt-clue">{hunt.clue}</p>
                  <p className="hunt-description">{hunt.description}</p>
                  <div className="hunt-card-footer">
                    <span>
                      {hunt.creator} · {formatDate(hunt.createdAt)}
                    </span>
                    <div className="hunt-card-actions">
                      <button
                        className={`found-button${hunt.foundBy ? " found-button-done" : ""}`}
                        disabled={
                          hunt.status !== "active" ||
                          !user ||
                          user.id === hunt.creatorId
                        }
                        onClick={() => claimHunt(hunt)}
                        type="button"
                      >
                        {hunt.foundBy
                          ? `Олсон: ${hunt.foundBy}`
                          : user?.id === hunt.creatorId
                            ? "Чиний нуусан бэлэг"
                            : user
                              ? "Би оллоо!"
                              : "Нэвтэрч олсноо тэмдэглэх"}
                      </button>
                      <button
                        aria-expanded={reportingHuntId === hunt.id}
                        className="report-button"
                        disabled={reportedHunts.has(hunt.id) || reportSubmitting}
                        onClick={() => {
                          if (!user) {
                            document
                              .getElementById("account")
                              ?.scrollIntoView({ behavior: "smooth" });
                            return;
                          }
                          setReportingHuntId((current) =>
                            current === hunt.id ? null : hunt.id,
                          );
                          setReportReason("unsafe_location");
                          setReportDetails("");
                        }}
                        type="button"
                      >
                        {reportedHunts.has(hunt.id)
                          ? "Мэдээлсэн"
                          : user
                            ? "Мэдээлэх"
                            : "Нэвтэрч мэдээлэх"}
                      </button>
                    </div>
                  </div>
                  {reportMessages[hunt.id] && (
                    <p
                      className={`report-message ${reportMessages[hunt.id].type}`}
                      role={
                        reportMessages[hunt.id].type === "error"
                          ? "alert"
                          : "status"
                      }
                    >
                      {reportMessages[hunt.id].text}
                    </p>
                  )}
                  {reportingHuntId === hunt.id && user && (
                    <form
                      className="report-form"
                      onSubmit={(event) => submitReport(event, hunt)}
                    >
                      <label>
                        Мэдээлэх шалтгаан
                        <select
                          onChange={(event) => {
                            const selectedReason = reportReasons.find(
                              ({ value }) => value === event.target.value,
                            );
                            if (selectedReason) {
                              setReportReason(selectedReason.value);
                            }
                          }}
                          value={reportReason}
                        >
                          {reportReasons.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Нэмэлт тайлбар (заавал биш)
                        <textarea
                          maxLength={500}
                          onChange={(event) =>
                            setReportDetails(event.target.value)
                          }
                          placeholder="Шалгаж үзэхэд туслах мэдээлэл"
                          rows={2}
                          value={reportDetails}
                        />
                      </label>
                      <div className="report-form-actions">
                        <button
                          className="text-button"
                          onClick={() => setReportingHuntId(null)}
                          type="button"
                        >
                          Болих
                        </button>
                        <button
                          className="found-button"
                          disabled={reportSubmitting}
                          type="submit"
                        >
                          {reportSubmitting
                            ? "Илгээж байна…"
                            : "Мэдээлэл илгээх"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </article>
              ))}
            </div>
            {visibleHunts.length === 0 && (
              <div className="empty-state">
                <span aria-hidden="true">✳</span>
                <h3>Энд одоохондоо эрэл алга.</h3>
                <p>Эхний бэлгийг чи нууж, сэжүүрээ бусадтай хуваалцаарай.</p>
                {user ? (
                  <button
                    className="button button-dark"
                    onClick={openForm}
                    type="button"
                  >
                    + Бэлэг нуух
                  </button>
                ) : (
                  <Link className="button button-dark" href="/#account">
                    Нэвтэрч бэлэг нуух
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <footer className="footer">
        <Link className="brand" href="/" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </Link>
        <p>Хотын өдөр тутмын амьдралд жаахан ид шид нэмье.</p>
        <span className="footer-location">УЛААНБААТАР, МОНГОЛ</span>
      </footer>
    </main>
  );
}
