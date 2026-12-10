"use client";

import { useState } from "react";
import CartService from "@/services/cart.service";

export default function CouponForm({
  cart,
  onCartChange,
}: {
  cart: any;
  onCartChange: (cart: any) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const coupons = Array.isArray(cart?.coupons) ? cart.coupons : [];

  async function apply() {
    if (!code.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      onCartChange(await CartService.applyCoupon(code.trim()));
      setCode("");
      setMessage("Coupon applied.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to apply coupon.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(codeToRemove: string) {
    setBusy(true);
    setMessage("");
    try {
      onCartChange(await CartService.removeCoupon(codeToRemove));
      setMessage("Coupon removed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to remove coupon.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="coupon-form">
      <h3>Have a coupon?</h3>
      <div className="coupon-controls">
        <label className="sr-only" htmlFor="coupon-code">Coupon code</label>
        <input
          id="coupon-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void apply();
            }
          }}
          placeholder="Enter coupon code"
          autoComplete="off"
          disabled={busy}
        />
        <button type="button" onClick={() => void apply()} disabled={busy || !code.trim()}>
          {busy ? "Applying…" : "Apply Coupon"}
        </button>
      </div>
      {coupons.map((coupon: any) => (
        <div className="coupon-applied" key={coupon.code}>
          <span>{coupon.code} applied</span>
          <button type="button" onClick={() => remove(coupon.code)} disabled={busy}>
            Remove
          </button>
        </div>
      ))}
      {message && <p className="coupon-message" role="status">{message}</p>}
    </div>
  );
}
