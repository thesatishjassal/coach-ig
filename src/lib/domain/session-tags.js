/** The four tags on every session: format, price, payment and platform. */
export const FORMATS = [
  ["one", "One to one"],
  ["group", "Group"],
];
export const PAYS = [
  ["online", "Online"],
  ["offline", "Offline"],
];
export const PLATFORMS = [
  ["", "My usual place"],
  ["google", "Google Meet"],
  ["zoom", "Zoom"],
  ["other", "Other"],
];
const pick = (options, value) => (options.some(([key]) => key === value) ? value : options[0][0]);

/** The tags as they are saved. Whether it's free comes from the price, so the two can't disagree. */
export const tagsOf = (service) => ({
  format: pick(FORMATS, service.format),
  pay: pick(PAYS, service.pay),
  platform: pick(PLATFORMS, service.platform),
});

const nameIn = (options, value) => options.find(([key]) => key === value)[1];

/** The tags in words, for the public page. usual is the coach's own usual place. */
export function tagWords(service, usual) {
  const { format, pay, platform } = tagsOf(service);
  return {
    format: nameIn(FORMATS, format),
    price: service.price ? "Paid" : "Free",
    pay: !service.price ? "" : pay === "online" ? "Pay online" : "Pay your coach directly",
    platform:
      platform === "" ? usual : platform === "other" ? "Video call" : nameIn(PLATFORMS, platform),
  };
}

/** Words that some sessions have and others don't, so each one is worth filtering by. */
export function filtersFor(services) {
  const kinds = ["format", "price", "pay", "platform"];
  const words = [
    ...new Set(kinds.flatMap((kind) => services.map(({ tags }) => tags[kind]))),
  ].filter(Boolean);
  return words.filter((word) => !services.every((service) => hasTag(service, word)));
}
export const hasTag = (service, word) => Object.values(service.tags).includes(word);
