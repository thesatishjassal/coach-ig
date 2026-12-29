const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(colour) {
  const [r, g, b] = colour.map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const whiteContrast = (colour) => 1.05 / (luminance(colour) + 0.05);

function darkenTo(colour, contrast) {
  let dark = colour;
  while (whiteContrast(dark) < contrast) dark = dark.map((value) => value * 0.93);
  return dark;
}

/** The colours the public page's styles use, as CSS. */
export function brandCss(hex) {
  const colour = parse(/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#241f1c");
  const deep = darkenTo(colour, 5);
  const hero = darkenTo(deep, 13);
  const rgb = (value) => value.map(Math.round).join();
  return `:root:root{--hero:${rgb(hero)};--brand:rgb(${rgb(colour)});--on:${
    whiteContrast(colour) >= 4.5 ? "#fff" : "#1b1a18"
  };--deep:rgb(${rgb(deep)})}`;
}
