import { useEffect, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { paintPointerArea } from '../../utils/graphDraw.js';
import { useGraphPainters } from '../../hooks/useGraphPainters.js';

/** Фізику, масштаб і перетягування робить бібліотека; ми лише малюємо вузли і закріплюємо перетягнуті. */
function GraphCanvas({ graphData, width, height, selectedId, matchingIds, onNodeClick, onBackgroundClick, onZoomChange, graphRef }) {
  const [hoveredId, setHoveredId] = useState(null);
  const hasFittedRef = useRef(false);
  const { paintNode, getLinkColor } = useGraphPainters({ links: graphData.links, selectedId, hoveredId, matchingIds });

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.d3Force('charge').strength(-180);
    graph.d3Force('link').distance((link) => (link.type === 'related' ? 80 : 45));
  }, [graphRef]);

  function handleEngineStop() {
    if (hasFittedRef.current) return;
    hasFittedRef.current = true;
    graphRef.current?.zoomToFit(400, 80);
  }

  /** Відпущений після перетягування вузол залишається на місці (закріплюється), як в Obsidian. */
  function handleNodeDragEnd(node) {
    node.fx = node.x;
    node.fy = node.y;
  }

  return (
    <ForceGraph2D
      ref={graphRef}
      graphData={graphData}
      width={width}
      height={height}
      nodeId="id"
      nodeCanvasObject={paintNode}
      nodePointerAreaPaint={paintPointerArea}
      nodeLabel={() => ''}
      linkColor={getLinkColor}
      linkWidth={(link) => (link.type === 'related' ? 1.5 : 0.8)}
      minZoom={0.2}
      maxZoom={8}
      cooldownTime={4000}
      // Без автопаузи полотно перемальовується постійно – підсвічування вибору і наведення завжди актуальне
      autoPauseRedraw={false}
      onNodeClick={onNodeClick}
      onNodeHover={(node) => setHoveredId(node ? node.id : null)}
      onNodeDragEnd={handleNodeDragEnd}
      onBackgroundClick={onBackgroundClick}
      onZoom={(transform) => onZoomChange(transform.k)}
      onEngineStop={handleEngineStop}
    />
  );
}

export default GraphCanvas;
