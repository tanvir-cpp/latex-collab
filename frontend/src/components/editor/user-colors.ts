const COLORS = [
  { color: "#b3261e", colorLight: "#b3261e33" },
  { color: "#0b57a4", colorLight: "#0b57a433" },
  { color: "#7a3db8", colorLight: "#7a3db833" },
  { color: "#8a5200", colorLight: "#8a520033" },
  { color: "#1c6f3a", colorLight: "#1c6f3a33" },
  { color: "#a3246e", colorLight: "#a3246e33" },
];

export function colorsFor(userId: string) {
  const sum = [...userId].reduce(
    (total, character) => total + character.charCodeAt(0),
    0,
  );
  return COLORS[sum % COLORS.length];
}
