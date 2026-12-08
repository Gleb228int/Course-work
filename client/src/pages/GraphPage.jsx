import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { useGraphView } from '../hooks/useGraphView.js';
import { useElementSize } from '../hooks/useElementSize.js';
import GraphCanvas from '../components/graph/GraphCanvas.jsx';
import GraphControls from '../components/graph/GraphControls.jsx';
import GraphSidePanel from '../components/graph/GraphSidePanel.jsx';
import Spinner from '../components/Spinner.jsx';
import { ErrorState } from '../components/PageStates.jsx';
import { PlusIcon } from '../components/Icons.jsx';

function EmptyGraph() {
  const { t } = useSettings();
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-semibold">{t('graph.emptyTitle')}</h1>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">{t('graph.emptyText')}</p>
      <Link to="/media/new" className="mt-5 inline-flex items-center gap-2 btn-primary px-4 py-2 text-sm">
        <PlusIcon /> {t('library.addFirst')}
      </Link>
    </div>
  );
}

function GraphWorkspace({ view }) {
  const { t } = useSettings();
  const { ref: canvasBoxRef, width, height } = useElementSize();

  // Escape закриває бічну панель. setSelectedId не змінюється між рендерами, тому підписка створюється
  // один раз.
  const { setSelectedId } = view;
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedId(null);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [setSelectedId]);

  return (
    <>
      <div ref={canvasBoxRef} className="absolute inset-0" role="img" aria-label={t('graph.canvasLabel')}>
        {width > 0 && (
          <GraphCanvas
            graphRef={view.graphRef}
            graphData={view.visibleGraph}
            width={width}
            height={height}
            selectedId={view.selectedNode?.id ?? null}
            matchingIds={view.matchingIds}
            onNodeClick={(node) => view.focusNode(node.id)}
            onBackgroundClick={() => view.setSelectedId(null)}
            onZoomChange={view.setScale}
          />
        )}
      </div>

      <GraphControls search={view.search} filters={view.filters} onToggleFilter={view.toggleFilter} zoom={view.zoom} />

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 space-y-1">
        <p className="rounded-md border border-zinc-200 bg-white/90 px-2.5 py-1 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/90" data-testid="graph-counter">
          {t('graph.counter', { items: view.counts.items, links: view.counts.related })}
        </p>
        <p className="hidden px-1 text-[11px] text-zinc-400 sm:block">{t('graph.hint')}</p>
      </div>

      {view.selectedNode && (
        <GraphSidePanel node={view.selectedNode} allNodes={view.visibleGraph.nodes} onSelect={view.focusNode} onClose={() => view.setSelectedId(null)} />
      )}
    </>
  );
}

function GraphPage() {
  const { t } = useSettings();
  const view = useGraphView();

  let content;
  if (view.isLoading) content = <div className="flex h-full items-center justify-center text-zinc-400"><Spinner className="h-8 w-8" label={t('common.loading')} /></div>;
  else if (view.errorCode) content = <div className="p-6"><ErrorState errorCode={view.errorCode} onRetry={view.reload} /></div>;
  else if (view.graph.nodes.length === 0) content = <EmptyGraph />;
  else content = <GraphWorkspace view={view} />;

  return (
    <div className="fixed inset-x-0 bottom-0 top-16 overflow-hidden bg-zinc-50 dark:bg-zinc-950">
      {content}
    </div>
  );
}

export default GraphPage;
