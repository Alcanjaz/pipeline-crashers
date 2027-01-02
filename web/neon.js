/** Writes `text` as a neon sign. One letter of it is failing: always the same one for the same words. */
export function neon(element, text, color = '') {
  const letters = [...text.matchAll(/[a-z]/gi)].map(m => m.index);
  const bad = letters[(text.length * 7 + 3) % letters.length];
  const tube = document.createElement('i');
  tube.textContent = text[bad];
  element.replaceChildren(text.slice(0, bad), tube, text.slice(bad + 1));
  element.style.setProperty('--tube', color);
  if (!color) element.style.removeProperty('--tube');
}
