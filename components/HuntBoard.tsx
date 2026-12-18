"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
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
        ) : visibleHunts.length > 0 ? (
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
        ) : (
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
