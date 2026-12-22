import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DiaryCard from '../components/DiaryCard';
import { EmptyState } from '../components/ui';
import { actions, useApp } from '../lib/store';
import { entriesVisibleTo } from '../lib/privacy';
import { DiaryIcon, EditIcon, TrashIcon } from '../components/Icons';
import { formatINR } from '../lib/format';

type ViewMode = 'owner' | 'visitor';

export default function DiaryListPage() {
  const app = useApp();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('owner');

  const allEntries = useMemo(() => [...app.entries].sort((a, b) => b.createdAt - a.createdAt), [app.entries]);
  const entries = useMemo(
    () => (viewMode === 'owner' ? allEntries : entriesVisibleTo(allEntries, 'visitor')),
    [allEntries, viewMode],
  );
  const hiddenCount = allEntries.length - entries.length;
  const totalSpend = entries.reduce((sum, e) => sum + (e.cost ?? 0), 0);
  const isVisitor = viewMode === 'visitor';

  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div>
          <h1>{isVisitor ? 'What others see' : 'My diary pages'}</h1>
          <p className="page-sub">
            {isVisitor
              ? 'This is your diary as a visitor sees it. Only public pages appear here.'
              : `One page for every place you have visited. ${entries.length} page${entries.length === 1 ? '' : 's'}${
                  entries.length > 0 ? ` · ${formatINR(totalSpend)} spent` : ''
                }`}
          </p>
        </div>
        {!isVisitor && (
          <Link to="/diary/new" className="btn btn--primary">
            <DiaryIcon size={18} /> Write a page
          </Link>
        )}
      </header>

      {allEntries.length > 0 && (
        <div className="feed-toolbar">
          <div className="segmented" role="group" aria-label="Diary view">
            <button
              type="button"
              className={`segmented__btn${viewMode === 'owner' ? ' is-on' : ''}`}
              aria-pressed={viewMode === 'owner'}
              onClick={() => setViewMode('owner')}
            >
              Only me
            </button>
            <button
              type="button"
              className={`segmented__btn${isVisitor ? ' is-on' : ''}`}
              aria-pressed={isVisitor}
              onClick={() => setViewMode('visitor')}
            >
              Public preview
            </button>
          </div>
          {isVisitor && hiddenCount > 0 && (
            <p className="meta">
              {hiddenCount} page{hiddenCount === 1 ? ' is' : 's are'} hidden from visitors: followers-only and private
              pages stay out.
            </p>
          )}
        </div>
      )}

      {entries.length === 0 ? (
        allEntries.length === 0 ? (
          <EmptyState
            title="No diary pages yet."
            action={
              <Link to="/map" className="btn">
                Find a place on the map
              </Link>
            }
          >
            Mark a place as visited on the map, then write its page here.
          </EmptyState>
        ) : (
          <EmptyState title="No public pages yet.">
            Visitors only see pages you set to Public. Switch back to “Only me” to change a page.
          </EmptyState>
        )
      ) : (
        <div className="diary-list">
          {entries.map((entry) => (
            <DiaryCard
              key={entry.id}
              entry={entry}
              place={app.places[entry.placeId]}
              showVisibility={!isVisitor}
              actions={
                isVisitor ? undefined : confirmId === entry.id ? (
                  <>
                    <span className="confirm-text">Delete this page?</span>
                    <button
                      type="button"
                      className="btn btn--small btn--primary"
                      onClick={() => {
                        actions.deleteEntry(entry.id);
                        setConfirmId(null);
                      }}
                    >
                      Delete
                    </button>
                    <button type="button" className="btn btn--small btn--quiet" onClick={() => setConfirmId(null)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <Link to={`/diary/${entry.id}/edit`} className="btn btn--small btn--quiet">
                      <EditIcon size={17} /> Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn--small btn--quiet"
                      onClick={() => setConfirmId(entry.id)}
                    >
                      <TrashIcon size={17} /> Delete
                    </button>
                  </>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
