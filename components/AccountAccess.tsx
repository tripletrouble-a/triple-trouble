"use client";

import { FormEvent, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export default function AccountAccess() {
  const [supabase, setSupabase] =
    useState<SupabaseClient<Database> | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    let client: SupabaseClient<Database>;
    try {
      client = getSupabaseBrowserClient();
      setSupabase(client);
    } catch (error) {
      setErrorMessage(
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
      if (active) setUser(session?.user ?? null);
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setErrorMessage(`Нэвтрэлтийн төлөвийг шалгаж чадсангүй: ${error.message}`);
          return;
        }
        setUser(data.session?.user ?? null);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Нэвтрэлтийн төлөвийг шалгаж чадсангүй.",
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

  async function requestSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setErrorMessage("Supabase тохиргоо хийгдээгүй байна.");
      return;
    }

    const requestedNickname = nickname.trim();
    if (requestedNickname.length < 2 || requestedNickname.length > 24) {
      setErrorMessage("Хоч 2-24 тэмдэгт байх ёстой.");
      return;
    }

    setBusy(true);
    setErrorMessage("");
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: new URL("hunts", window.location.href).toString(),
          shouldCreateUser: true,
          data: { nickname: requestedNickname },
        },
      });
      if (error) throw new Error(error.message);
      setMessage("Нэвтрэх холбоосыг имэйл рүү илгээлээ. Ирсэн имэйлээ шалгана уу.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Нэвтрэх холбоос илгээж чадсангүй: ${error.message}`
          : "Нэвтрэх холбоос илгээж чадсангүй.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setErrorMessage("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Системээс гарч чадсангүй: ${error.message}`
          : "Системээс гарч чадсангүй.",
      );
    }
  }

  return (
    <div className="account-card">
      <div className="form-heading">
        <div>
          <p className="eyebrow">ХЭРЭГЛЭГЧИЙН БҮРТГЭЛ</p>
          <h3>{user ? "Тавтай морил!" : "Нэвтрэх / бүртгүүлэх"}</h3>
        </div>
        <span aria-hidden="true" className="account-card-mark">
          ✦
        </span>
      </div>

      {!ready ? (
        <p className="loading-note">Бүртгэлийн төлөвийг шалгаж байна…</p>
      ) : user ? (
        <div className="account-signed-in">
          <p>
            <strong>{user.email}</strong>
            <br />
            Та нэвтэрсэн байна. Эрлийн самбар дээр бэлэг нийтлэх эсвэл сэжүүр
            үзээрэй.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/hunts">
              Эрлийн самбар руу <span aria-hidden="true">→</span>
            </Link>
            <button className="text-button" onClick={signOut} type="button">
              Гарах
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="auth-description">
            Нууц үг шаардлагагүй. Имэйлээ баталгаажуулсны дараа эрлийн бүх
            боломж нээгдэнэ.
          </p>
          <form className="account-fields" onSubmit={requestSignIn}>
            <label>
              Таны хоч
              <input
                autoComplete="nickname"
                maxLength={24}
                minLength={2}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="Жишээ нь: Хотын найз"
                required
                value={nickname}
              />
            </label>
            <label>
              Имэйл хаяг
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <button className="button button-dark" disabled={busy} type="submit">
              {busy ? "Илгээж байна…" : "Үргэлжлүүлэх"}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        </>
      )}

      {message && (
        <p className="form-message form-message-success" role="status">
          {message}
        </p>
      )}
      {errorMessage && (
        <p className="form-message form-message-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
