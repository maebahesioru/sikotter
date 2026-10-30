"use client";

import { useActionState } from "react";
import { repayAction } from "@/app/actions/economy";
import type { EconomyActionResult } from "@/app/actions/economy";
import { FormMessage, SubmitButton } from "@/components/economy/FormParts";

const initial: EconomyActionResult = {};

export function RepayForm({ debt }: { debt: number }) {
  const [state, formAction] = useActionState(repayAction, initial);

  if (debt <= 0) {
    return <p className="text-[13px] muted">借金はありません。残高がマイナスになったときだけ返済できます。</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <label htmlFor="repay-amount" className="text-[13px] font-bold">
        返済する額（1〜{debt.toLocaleString("ja-JP")}🪙）
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="repay-amount"
          name="amount"
          type="number"
          inputMode="numeric"
          min={1}
          max={debt}
          defaultValue={debt}
          className="input w-32"
          required
        />
        <SubmitButton>返済する</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
