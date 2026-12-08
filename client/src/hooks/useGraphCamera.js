import { useRef, useState } from 'react';

const ZOOM_STEP = 1.4;
const FOCUS_ZOOM = 2;
const ANIMATION_MS = 500;
const MOBILE_BREAKPOINT = 640;
const MOBILE_SHIFT_PX = 160; // наскільки підняти обраний вузол над центром екрана на телефоні

export function useGraphCamera() {
  const graphRef = useRef(null);
  const [scale, setScale] = useState(1);

  /**
   * На телефоні панель деталей виїжджає знизу, тому камеру зміщуємо так, щоб вузол був у верхній частині
   * екрана.
   */
  function flyToNode(node) {
    if (!graphRef.current || node.x === undefined) return;
    const targetZoom = Math.max(scale, FOCUS_ZOOM);
    const isNarrowScreen = window.innerWidth < MOBILE_BREAKPOINT;
    const shiftY = isNarrowScreen ? MOBILE_SHIFT_PX / targetZoom : 0;
    graphRef.current.centerAt(node.x, node.y + shiftY, ANIMATION_MS);
    graphRef.current.zoom(targetZoom, ANIMATION_MS);
  }

  /**
   * Вузли – робочі об’єкти force-graph (вона пише в них x, y, fx, fy); відкріплення через fx/fy –
   * документований спосіб бібліотеки.
   */
  function resetLayout(nodes) {
    for (const node of nodes) {
      // oxlint-disable-next-line react/immutability
      node.fx = undefined;
      node.fy = undefined;
    }
    graphRef.current?.d3ReheatSimulation();
  }

  return {
    graphRef,
    scale,
    setScale,
    flyToNode,
    resetLayout,
    zoomIn: () => graphRef.current?.zoom(scale * ZOOM_STEP, 250),
    zoomOut: () => graphRef.current?.zoom(scale / ZOOM_STEP, 250),
    fit: () => graphRef.current?.zoomToFit(ANIMATION_MS, 80),
  };
}
