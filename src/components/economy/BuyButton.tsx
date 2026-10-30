"use client";

import type { FormEvent } from "react";
import { useActionState } from "react";
import { buyHandleAction } from "@/app/actions/economy";
import type { EconomyActionResult } from "@/app/actions/economy";
import { FormMessage, SubmitButton } from "@/components/economy/FormParts";

const initial: EconomyActionResult = {};

export function BuyButton({ saleId, handle, price }: { saleId: string; handle: string; price: number }) {
  const [state, formAction] = useActionState(buyHandleAction, initial);

  function confirmPurchase(event: FormEvent<HTMLFormElement>) {
    const message =
      "@" + handle + " を " + price.toLocaleString("ja-JP") + "🪙 で購入します。よろしいですか？";
    if (!window.confirm(message)) event.preventDefault();
  }

  return (
    <form action={formAction} onSubmit={confirmPurchase} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="saleId" value={saleId} />
      <SubmitButton>買う</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
