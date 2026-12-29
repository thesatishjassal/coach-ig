"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { loadPaypal, loadStripe } from "@/lib/payment-scripts";
import { firstName } from "@/lib/text";
import { isTaken } from "./BookingDialog";
import { usePublicPage } from "./PublicPageProvider";

const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** One of the page's colours as #rrggbb, which is what Stripe's card form accepts. */
function hexOf(variable) {
  const parts = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .match(/\d+/g) ?? ["1", "33", "105"];
  return `#${parts
    .slice(0, 3)
    .map((part) => (+part).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function PaymentStep(props) {
  const { service, details, busy } = props;
  const { view, money, send, refresh } = usePublicPage();
  const [cardReady, setCardReady] = useState(false);
  const [paidId, setPaidId] = useState("");
  const cardBox = useRef(null);
  const paypalBox = useRef(null);
  const card = useRef(undefined);
  const secret = useRef("");
  /* the payment forms are made once, but always use the latest answers */
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const { stripe: stripeKey, stripeAccount, paypal: paypalId, paypalMerchant, currency } = view;
  const amount = Math.round(service.price * 100);

  function fail(message) {
    const { onError, onBusy } = latest.current;
    onError(message);
    onBusy(false);
  }
  /** Never charges a price the visitor hasn't seen. */
  async function openOrder(action) {
    const opened = await send(action, latest.current.order);
    latest.current.onHeld(opened.until);
    if (opened.amount === amount) return opened;
    await refresh();
    throw new Error(
      `The price has changed to ${money(opened.amount / 100)}. Please check it before you pay.`,
    );
  }

  const mountCard = useRef(async (isCurrent) => {
    if (!stripeKey) return undefined;
    const stripe = await loadStripe(stripeKey, stripeAccount);
    if (!isCurrent() || !cardBox.current) return undefined;
    const elements = stripe.elements({
      mode: "payment",
      amount,
      currency: currency.toLowerCase(),
      allowedPaymentMethodTypes: ["card"],
      locale: "en-GB",
      appearance: {
        theme: "stripe",
        variables: {
          colorPrimary: hexOf("--deep"),
          colorText: "#1a1d23",
          colorDanger: "#a8112a",
          borderRadius: "10px",
          fontFamily: '"Gill Sans", Arial, sans-serif',
          fontSizeBase: "16px",
          spacingUnit: "4px",
        },
      },
    });
    const form = elements.create("payment", {
      layout: { type: "tabs", defaultCollapsed: false },
      defaultValues: {
        billingDetails: { name: details.name, email: details.email, address: { country: "GB" } },
      },
    });
    form.on("ready", () => setCardReady(true));
    form.on("loaderror", () => fail("The card form didn’t load. Please try again."));
    form.mount(cardBox.current);
    card.current = { stripe, elements };
    return () => form.destroy();
  });

  const mountPaypal = useRef(async (isCurrent) => {
    if (!paypalId) return undefined;
    const paypal = await loadPaypal(paypalId, currency, paypalMerchant);
    if (!isCurrent() || !paypalBox.current) return undefined;
    let explained = false;
    const buttons = paypal.Buttons({
      style: { layout: "horizontal", tagline: false, height: 48, shape: "rect", color: "gold" },
      async createOrder() {
        const { onError, onBusy } = latest.current;
        explained = false;
        onError("");
        onBusy(true);
        try {
          const { id } = await openOrder("pporder");
          if (!id) throw new Error("PayPal couldn’t start. Please try again.");
          return id;
        } catch (error) {
          explained = true;
          fail(messageOf(error));
          throw error;
        }
      },
      async onApprove({ orderID }) {
        const { onBusy, onPaid, onTaken } = latest.current;
        onBusy(true);
        try {
          onPaid(await send("pppaid", { id: orderID }));
        } catch (error) {
          const message = messageOf(error);
          if (isTaken(message)) await onTaken(message);
          else fail(message);
        }
      },
      onCancel: () => latest.current.onBusy(false),
      onError: () => {
        if (!explained) fail("PayPal couldn’t finish. Please try again.");
      },
    });
    await buttons.render(paypalBox.current);
    return () => void buttons.close().catch(() => {});
  });

  useEffect(() => {
    let current = true;
    const cleanups = [];
    for (const mount of [mountCard.current, mountPaypal.current]) {
      mount(() => current).then(
        (cleanup) => {
          if (!cleanup) return;
          if (current) cleanups.push(cleanup);
          else cleanup();
        },
        (error) => current && latest.current.onError(messageOf(error)),
      );
    }
    return () => {
      current = false;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  async function payByCard(event) {
    event.preventDefault();
    if (busy || !card.current) return;
    const { stripe, elements } = card.current;
    props.onBusy(true);
    props.onError("");
    try {
      let id = paidId;
      if (!id) {
        const check = await elements.submit();
        if (check.error) return fail(check.error.message || "Check your card details.");
        secret.current ||= (await openOrder("checkout")).clientSecret ?? "";
        const paid = await stripe.confirmPayment({
          elements,
          clientSecret: secret.current,
          confirmParams: { return_url: window.location.href.split(/[?#]/)[0] },
          redirect: "if_required",
        });
        if (paid.error || !paid.paymentIntent) {
          return fail(paid.error?.message || "Your card wasn’t accepted. Please try another.");
        }
        id = paid.paymentIntent.id;
        setPaidId(id);
      }
      const result = await send("paid", { id }).catch((error) => {
        if (isTaken(messageOf(error))) throw error;
        throw new Error(
          "Your payment went through, but we couldn’t confirm the booking yet. Press the button to check again. You won’t be charged twice.",
        );
      });
      props.onPaid(result);
    } catch (error) {
      const message = messageOf(error);
      if (isTaken(message)) await props.onTaken(message);
      else fail(message);
    }
  }

  let button = `Pay ${money(service.price)}`;
  if (busy) button = "Paying…";
  else if (paidId) button = "Check my booking";
  const through = [stripeKey && "Stripe", paypalId && "PayPal"].filter(Boolean).join(" or ");

  return (
    <form onSubmit={payByCard}>
      {stripeKey && (
        <>
          <div className="card">
            {!cardReady && <p className="wait">Loading the secure card form…</p>}
            <div ref={cardBox} />
          </div>
          <button className="btn full" disabled={busy || !cardReady}>
            {button}
          </button>
        </>
      )}
      {/* PayPal steps aside once a card has been charged, so nobody pays twice */}
      {paypalId && (
        <div hidden={!!paidId}>
          {stripeKey && (
            <p className="or">
              <span>or</span>
            </p>
          )}
          <div ref={paypalBox} />
        </div>
      )}
      <p className="safe">
        <Icon name="lock" />
        <span>
          Paid securely through {through}. {firstName(view.name)} never sees your card details.
        </span>
      </p>
    </form>
  );
}
