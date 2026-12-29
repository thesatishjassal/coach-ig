export const URL_FIELD = { type: "url", placeholder: "https://" };

export const toLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
