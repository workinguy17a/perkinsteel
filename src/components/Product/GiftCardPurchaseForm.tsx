"use client";

import { useState } from "react";
import CartService from "@/services/cart.service";
import { Product } from "@/types/product";

interface Props {
  product: Product;
}

export default function GiftCardPurchaseForm({ product }: Props) {
  const options = product.giftCardOptions ?? [];
  const [selectedVariationId, setSelectedVariationId] = useState(
    String(options[0]?.variationId ?? "")
  );
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const selectedOption = options.find(
    (option) => String(option.variationId) === selectedVariationId
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOption) {
      setError("Please select a gift card amount.");
      return;
    }

    try {
      setAdding(true);
      setAdded(false);
      setError("");
      await CartService.addGiftCard(
        product.id,
        selectedOption.value,
        selectedOption.amount,
        recipientEmail,
        senderName,
        message
      );
      setAdded(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to add gift card to cart."
      );
    } finally {
      setAdding(false);
    }
  };

  if (options.length === 0) {
    return (
      <p className="product-cart-error" role="alert">
        Gift card amounts are temporarily unavailable. Please contact us for help.
      </p>
    );
  }

  return (
    <form className="pw-gift-card-form" onSubmit={handleSubmit}>
      <label className="pw-gift-card-field">
        <span>Gift Card Amount</span>
        <select
          value={selectedVariationId}
          onChange={(event) => setSelectedVariationId(event.target.value)}
          required
        >
          {options.map((option) => (
            <option key={option.variationId} value={option.variationId}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="pw-gift-card-field">
        <span>To (recipient email)</span>
        <input
          type="email"
          value={recipientEmail}
          onChange={(event) => setRecipientEmail(event.target.value)}
          placeholder="Recipient email address"
          autoComplete="email"
          required
        />
      </label>

      <label className="pw-gift-card-field">
        <span>From</span>
        <input
          type="text"
          value={senderName}
          onChange={(event) => setSenderName(event.target.value)}
          placeholder="Your name"
          autoComplete="name"
          required
        />
      </label>

      <label className="pw-gift-card-field">
        <span>Message <small>(optional)</small></span>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value.slice(0, 500))}
          placeholder="Add a message"
          maxLength={500}
          rows={4}
        />
      </label>

      {error && <p className="product-cart-error" role="alert">{error}</p>}
      {added && <p role="status">Gift card added to your cart.</p>}

      <button
        type="submit"
        className="product-add-cart"
        disabled={adding || !selectedOption}
      >
        {adding ? "Adding..." : "Add Gift Card to Cart"}
      </button>
    </form>
  );
}
