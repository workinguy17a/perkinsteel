const STORE_API =
  "https://admin.perkinssteel.com/wp-json/wc/store/v1";

function appendFormValue(
  params: URLSearchParams,
  key: string,
  value: unknown
) {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      appendFormValue(params, `${key}[${index}]`, item)
    );
    return;
  }

  if (value && typeof value === "object") {
    Object.entries(value).forEach(([childKey, childValue]) =>
      appendFormValue(params, `${key}[${childKey}]`, childValue)
    );
    return;
  }

  if (value !== undefined && value !== null) {
    params.append(key, String(value));
  }
}

function encodeFormBody(payload: Record<string, unknown>) {
  const params = new URLSearchParams();
  Object.entries(payload).forEach(([key, value]) =>
    appendFormValue(params, key, value)
  );
  return params.toString();
}

export async function GET(request: Request) {
  const cartToken = request.headers.get("Cart-Token");

  const response = await fetch(`${STORE_API}/cart`, {
    method: "GET",
    headers: cartToken
      ? { "Cart-Token": cartToken }
      : {},
    cache: "no-store",
  });

  const data = await response.json();

  const headers = new Headers();

  const newCartToken =
    response.headers.get("Cart-Token");

  if (newCartToken) {
    headers.set("Cart-Token", newCartToken);
  }

  return Response.json(data, {
    status: response.status,
    headers,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const cartToken =
      request.headers.get("Cart-Token");

    let endpoint = "";
    let payload: any = {};
    let formEncoded = false;

    if (body.action === "add") {
      endpoint = "/cart/add-item";

      payload = {
        id: Number(body.id),
        quantity: Number(body.quantity ?? 1),
      };
    }

    if (body.action === "addGiftCard") {
      const recipientEmail = String(body.recipientEmail ?? "").trim();
      const senderName = String(body.senderName ?? "").trim();
      const amount = Number(body.amount);
      const variationValue = String(body.variationValue ?? "").trim();

      if (
        !Number.isInteger(Number(body.id)) ||
        !variationValue ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !senderName ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)
      ) {
        return Response.json(
          { message: "Select a gift card amount and enter valid recipient and sender details." },
          { status: 400 }
        );
      }

      endpoint = "/cart/add-item";
      formEncoded = true;
      payload = {
        id: Number(body.id),
        quantity: 1,
        variation: [
          { attribute: "Gift Card Amount", value: variationValue },
        ],
        pw_gift_card_amount: String(amount),
        pw_gift_card_to: recipientEmail,
        pw_gift_card_from: senderName,
        pw_gift_card_message: String(body.message ?? "").slice(0, 500),
      };
    }

    if (body.action === "update") {
      endpoint = "/cart/update-item";

      payload = {
        key: body.key,
        quantity: Number(body.quantity),
      };
    }

    if (body.action === "remove") {
      endpoint = "/cart/remove-item";

      payload = {
        key: body.key,
      };
    }

    if (body.action === "customer") {
      endpoint = "/cart/update-customer";

      payload = {
        billing_address: body.billing_address,
        shipping_address: body.shipping_address,
      };
    }

    if (body.action === "shipping") {
      endpoint = "/cart/select-shipping-rate";

      payload = {
        package_id: body.package_id,
        rate_id: body.rate_id,
      };
    }

    if (body.action === "applyCoupon") {
      endpoint = "/cart/apply-coupon";
      payload = { code: String(body.code ?? "").trim() };
    }

    if (body.action === "removeCoupon") {
      endpoint = "/cart/remove-coupon";
      payload = { code: String(body.code ?? "").trim() };
    }

    if (!endpoint) {
      return Response.json(
        {
          message: "Invalid cart action",
          received: body,
        },
        {
          status: 400,
        }
      );
    }

    const response = await fetch(
      `${STORE_API}${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": formEncoded
            ? "application/x-www-form-urlencoded"
            : "application/json",
          ...(cartToken
            ? {
                "Cart-Token": cartToken,
              }
            : {}),
        },
        body: formEncoded
          ? encodeFormBody(payload)
          : JSON.stringify(payload),
        cache: "no-store",
      }
    );

    const responseText =
      await response.text();

    console.log(
      "Woo cart status:",
      response.status
    );

    console.log(
      "Woo cart response:",
      responseText
    );

    let data: any;

    try {
      data = JSON.parse(responseText);
    } catch {
      data = {
        message: responseText,
      };
    }

    const headers = new Headers();

    const newCartToken =
      response.headers.get("Cart-Token");

    if (newCartToken) {
      headers.set(
        "Cart-Token",
        newCartToken
      );
    }

    return Response.json(data, {
      status: response.status,
      headers,
    });
  } catch (error) {
    console.error(
      "Cart route error:",
      error
    );

    return Response.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Cart request failed",
      },
      {
        status: 500,
      }
    );
  }
}
