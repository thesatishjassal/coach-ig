/** Stripe's and PayPal's own scripts, loaded only when someone reaches the payment step. */

const loading = new Map();

function loadScript(src, problem) {
  const started = loading.get(src);
  if (started) return started;
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loading.delete(src); // so trying again can work
      reject(new Error(problem));
    };
    document.head.append(script);
  });
  loading.set(src, promise);
  return promise;
}

/** The money goes straight to the coach, so Stripe is told whose account it is. */
export async function loadStripe(key, account) {
  const problem = "The card form didn’t load. Check your connection and try again.";
  await loadScript("https://js.stripe.com/endive/stripe.js", problem);
  if (!window.Stripe) throw new Error(problem);
  return window.Stripe(key, account ? { stripeAccount: account } : undefined);
}

export async function loadPaypal(clientId, currency, merchant) {
  const problem = "PayPal didn’t load. Check your connection and try again.";
  const query = new URLSearchParams({
    "client-id": clientId,
    currency,
    intent: "capture",
    components: "buttons",
  });
  if (merchant) query.set("merchant-id", merchant);
  await loadScript(`https://www.paypal.com/sdk/js?${query}`, problem);
  if (!window.paypal) throw new Error(problem);
  return window.paypal;
}
