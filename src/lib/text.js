export const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const TITLE = /^(Dr|Mr|Mrs|Ms|Miss)\.? /;

export const firstName = (name) => name.replace(TITLE, "").split(" ")[0];

export const initials = (name) =>
  name
    .replace(TITLE, "")
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** A UK or international number the way wa.me wants it. */
export const whatsappNumber = (phone = "") =>
  phone
    .replace(/[^\d+]/g, "")
    .replace(/^\+|^00/, "")
    .replace(/^0/, "44");

export const whatsappLink = (phone, text) => {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : "";
};

export const mailLink = (email, subject, body) =>
  email
    ? `mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : "";

export const formatMoney = (amount, currency = "GBP") =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);

/** Formats a plain day such as 2027-01-05, whatever the time zone. */
export const formatDay = (day, options) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${day}T12:00:00Z`),
  );

/** The clock time where the reader is, or "" if it is the same as the coach's. */
export function timeThere(at, coachZone, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const clock = (timeZone, options) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", ...options }).format(at);
  const time = { hour: "2-digit", minute: "2-digit" };
  const day = { weekday: "short" };
  if (clock(zone, { ...day, ...time }) === clock(coachZone, { ...day, ...time })) return "";
  const sameDay = clock(zone, day) === clock(coachZone, day);
  return sameDay ? clock(zone, time) : `${clock(zone, day)} ${clock(zone, time)}`;
}

/** Downloads rows as a spreadsheet file. Cells that look like formulas are made safe. */
export function downloadCsv(name, rows) {
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const content = `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  downloadFile(name, content, "text/csv");
}

export function downloadFile(name, content, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
