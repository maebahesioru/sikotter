"use client";

import { useActionState, useState } from "react";
import { updateProfileAction, type ProfileFormState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { ImageField } from "@/components/profile/ImageField";

export type ProfileEditValues = {
  displayName: string;
  bio: string;
  location: string | null;
  website: string | null;
  avatarUrl: string | null;
  headerUrl: string | null;
};

const BIO_LIMIT = 160;
const LOCATION_LIMIT = 50;

export function ProfileEditForm({ user }: { user: ProfileEditValues }) {
  const [state, formAction] = useActionState<ProfileFormState, FormData>(updateProfileAction, {});
  const [bio, setBio] = useState(user.bio ?? "");
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <ImageField name="headerUrl" label="ヘッダー画像" initialValue={user.headerUrl} variant="banner" />
      <ImageField name="avatarUrl" label="プロフィール画像" initialValue={user.avatarUrl} variant="avatar" />

      <div>
        <label htmlFor="displayName" className="mb-1 block text-[13px] font-bold">
          表示名
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          className="input"
          defaultValue={user.displayName}
          maxLength={30}
          required
          autoComplete="nickname"
        />
        {errors.displayName && (
          <p className="mt-1 text-[12px]" style={{ color: "var(--danger)" }}>
            {errors.displayName}
          </p>
        )}
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="bio" className="text-[13px] font-bold">
            自己紹介
          </label>
          <span className="text-[12px] mute2" aria-live="polite">
            {bio.length} / {BIO_LIMIT}
          </span>
        </div>
        <textarea
          id="bio"
          name="bio"
          className="textarea"
          rows={4}
          value={bio}
          onChange={(event) => setBio(event.target.value.slice(0, BIO_LIMIT))}
          maxLength={BIO_LIMIT}
          placeholder="自己紹介を書いてみましょう"
        />
        {errors.bio && (
          <p className="mt-1 text-[12px]" style={{ color: "var(--danger)" }}>
            {errors.bio}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="location" className="mb-1 block text-[13px] font-bold">
          場所
        </label>
        <input
          id="location"
          name="location"
          type="text"
          className="input"
          defaultValue={user.location ?? ""}
          maxLength={LOCATION_LIMIT}
          placeholder="日本"
        />
        {errors.location && (
          <p className="mt-1 text-[12px]" style={{ color: "var(--danger)" }}>
            {errors.location}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="website" className="mb-1 block text-[13px] font-bold">
          ウェブサイト
        </label>
        <input
          id="website"
          name="website"
          type="url"
          inputMode="url"
          className="input"
          defaultValue={user.website ?? ""}
          placeholder="https://example.com"
          autoComplete="url"
          spellCheck={false}
        />
        {errors.website && (
          <p className="mt-1 text-[12px]" style={{ color: "var(--danger)" }}>
            {errors.website}
          </p>
        )}
      </div>

      {state.error && (
        <p className="text-[13px]" style={{ color: "var(--danger)" }}>
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p className="text-[13px]" style={{ color: "var(--good)" }}>
          {state.message}
        </p>
      )}

      <div className="flex justify-end">
        <SubmitButton className="btn btn-primary" pendingLabel="保存中…">
          保存
        </SubmitButton>
      </div>
    </form>
  );
}
