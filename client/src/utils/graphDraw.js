import { CATEGORY_BY_KEY } from '../constants/media.js';

/** Координати тут – в «одиницях графа», globalScale – поточний масштаб (1 = 100%). */

export const CATEGORY_RADIUS = 16;
export const ITEM_RADIUS = 9;
const LABEL_MIN_SCALE = 0.8; // підписи записів ховаємо при сильному віддаленні, щоб не було «каші»
const DIMMED_ALPHA = 0.15; // прозорість «приглушених» вузлів (не відповідають пошуку/наведенню)

function getThemeColors() {
  const isDark = document.documentElement.classList.contains('dark');
  return {
    text: isDark ? '#e4e4e7' : '#27272a',
    background: isDark ? '#18181b' : '#ffffff',
    selectedRing: isDark ? '#fafafa' : '#18181b',
  };
}

export function getNodeRadius(node) {
  return node.type === 'category' ? CATEGORY_RADIUS : ITEM_RADIUS;
}

export function drawNode(node, ctx, globalScale, state) {
  const colors = getThemeColors();
  const color = CATEGORY_BY_KEY[node.category]?.color || '#71717a';
  const radius = getNodeRadius(node);
  const isCategory = node.type === 'category';

  ctx.globalAlpha = state.isDimmed ? DIMMED_ALPHA : 1;

  ctx.beginPath();
  ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = isCategory ? color : colors.background;
  ctx.fill();
  ctx.lineWidth = isCategory ? 0 : 1.5;
  ctx.strokeStyle = color;
  if (!isCategory) ctx.stroke();

  if (state.isSelected || state.isHovered) {
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius + 3, 0, 2 * Math.PI);
    ctx.lineWidth = state.isSelected ? 2 : 1;
    ctx.strokeStyle = colors.selectedRing;
    ctx.stroke();
  }

  drawLetter(node, ctx, radius, isCategory ? '#ffffff' : color, state.label);
  drawLabel(node, ctx, globalScale, radius, colors.text, state);

  ctx.globalAlpha = 1;
}

function drawLetter(node, ctx, radius, color, label) {
  ctx.font = `${radius}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(label.charAt(0).toUpperCase(), node.x, node.y + radius * 0.05);
}

/** Розмір шрифту ділимо на масштаб, щоб на екрані підпис залишався однаковим. */
function drawLabel(node, ctx, globalScale, radius, color, state) {
  const isCategory = node.type === 'category';
  const showLabel = isCategory || globalScale >= LABEL_MIN_SCALE || state.isSelected || state.isHovered;
  if (!showLabel) return;

  const fontSize = (isCategory ? 13 : 11) / globalScale;
  ctx.font = `${isCategory ? '600 ' : ''}${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.fillText(truncate(state.label, 24), node.x, node.y + radius + 3);
}

export function truncate(text, maxLength) {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

/** Вузол малюємо самі, тому бібліотеці треба вказати область для кліку – коло того самого радіуса. */
export function paintPointerArea(node, color, ctx) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(node.x, node.y, getNodeRadius(node) + 2, 0, 2 * Math.PI);
  ctx.fill();
}
