"use client";

import { useActionState } from "react";
import { listHandleAction } from "@/app/actions/economy";
import type { EconomyActionResult } from "@/app/actions/economy";
import { FormMessage, SubmitButton } from "@/components/economy/FormParts";

const initial: EconomyActionResult = {};

export function ListHandleForm({
  handle,
  openHandle,
  feeRate,
}: {
  handle: string;
  openHandle: string | null;
  feeRate: number;
}) {
  const [state, formAction] = useActionState(listHandleAction, initial);

  if (openHandle) {
    return (
      <p className="text-[13px] muted">
        @{openHandle} を出品中です。売れるか取り消すまで、次の出品はできません。
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <p className="text-[13px]">
        出品するハンドル: <span className="font-bold">@{handle}</span>
      </p>
      <label htmlFor="list-price" className="text-[12px] muted">
        価格（100〜100,000🪙）／ 手数料 {Math.round(feeRate * 100)}% を差し引いた額が入金されます
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="list-price"
          name="price"
          type="number"
          inputMode="numeric"
          min={100}
          max={100000}
          step={100}
          defaultValue={1000}
          className="input w-32"
          required
        />
        <SubmitButton>出品する</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
