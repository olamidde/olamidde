import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { initialPullRequests } from './data';
import type { PullRequest } from './types';
import {
  ArchiveIcon,
  CheckIcon,
  GitMergeIcon,
  GitPullRequestClosedIcon,
  GitPullRequestDraftIcon,
  GitPullRequestIcon,
  SearchIcon,
  TriangleDownIcon,
  XIcon,
} from './Icons';

type Tab = 'open' | 'closed' | 'archived';
type BulkAction = 'open' | 'closed' | 'archived' | 'unarchived';

const actionLabels: Record<BulkAction, string> = {
  open: 'Open',
  closed: 'Closed',
  archived: 'Archived',
  unarchived: 'Unarchived',
};

function StateIcon({ pr }: { pr: PullRequest }) {
  if (pr.state === 'merged') return <GitMergeIcon className="state-icon merged" />;
  if (pr.state === 'closed') return <GitPullRequestClosedIcon className="state-icon closed" />;
  if (pr.state === 'draft') return <GitPullRequestDraftIcon className="state-icon draft" />;
  return <GitPullRequestIcon className="state-icon open" />;
}

export default function App() {
  const [prs, setPrs] = useState<PullRequest[]>(initialPullRequests);
  const [tab, setTab] = useState<Tab>('open');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(
    () => ({
      open: prs.filter((pr) => !pr.archived && (pr.state === 'open' || pr.state === 'draft')).length,
      closed: prs.filter((pr) => !pr.archived && (pr.state === 'closed' || pr.state === 'merged')).length,
      archived: prs.filter((pr) => pr.archived).length,
    }),
    [prs]
  );

  const visible = useMemo(() => {
    const byTab = prs.filter((pr) => {
      if (tab === 'archived') return pr.archived;
      if (pr.archived) return false;
      if (tab === 'open') return pr.state === 'open' || pr.state === 'draft';
      return pr.state === 'closed' || pr.state === 'merged';
    });
    const q = query.trim().toLowerCase();
    if (!q) return byTab;
    return byTab.filter((pr) => pr.title.toLowerCase().includes(q));
  }, [prs, tab, query]);

  const visibleSelectedCount = visible.filter((pr) => selected.has(pr.id)).length;
  const allVisibleSelected = visible.length > 0 && visibleSelectedCount === visible.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = visibleSelectedCount > 0 && !allVisibleSelected;
    }
  }, [visibleSelectedCount, allVisibleSelected]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const switchTab = (next: Tab) => {
    setTab(next);
    setSelected(new Set());
    setMenuOpen(false);
  };

  const toggleOne = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelected(allVisibleSelected ? new Set() : new Set(visible.map((pr) => pr.id)));
  };

  const applyBulkAction = (action: BulkAction) => {
    const count = visibleSelectedCount;
    setPrs((prev) =>
      prev.map((pr) => {
        if (!selected.has(pr.id)) return pr;
        switch (action) {
          case 'open':
            return { ...pr, state: 'open' as const, reviewStatus: 'Review required' };
          case 'closed':
            return { ...pr, state: 'closed' as const };
          case 'archived':
            return { ...pr, archived: true };
          case 'unarchived':
            return { ...pr, archived: false };
        }
      })
    );
    setSelected(new Set());
    setMenuOpen(false);
    setToast(
      `${count} pull request${count === 1 ? '' : 's'} marked as ${actionLabels[action].toLowerCase()}.`
    );
  };

  return (
    <div className="page">
      <div className="toolbar">
        <button className="filters-button" type="button">
          Filters <TriangleDownIcon />
        </button>
        <div className="search-box">
          <SearchIcon className="search-icon" />
          <span className="search-prefix">is:open is:pr author:msfeldstein</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pull requests"
            aria-label="Search pull requests"
          />
        </div>
        <button className="labels-button" type="button">
          Labels
        </button>
      </div>

      {toast && (
        <div className="toast" role="status">
          <CheckIcon className="toast-icon" />
          {toast}
          <button className="toast-dismiss" onClick={() => setToast(null)} aria-label="Dismiss">
            <XIcon size={14} />
          </button>
        </div>
      )}

      <div className="list">
        <div className="list-header">
          <input
            ref={selectAllRef}
            type="checkbox"
            className="checkbox"
            checked={allVisibleSelected}
            onChange={toggleAllVisible}
            aria-label="Select all pull requests"
          />
          {visibleSelectedCount > 0 ? (
            <>
              <span className="selected-count">{visibleSelectedCount} selected</span>
              <div className="mark-as" ref={menuRef}>
                <button
                  className="mark-as-button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  Mark as <TriangleDownIcon />
                </button>
                {menuOpen && (
                  <div className="mark-as-menu" role="menu">
                    <div className="menu-title">Actions</div>
                    {(['open', 'closed', 'archived', 'unarchived'] as BulkAction[]).map((action) => (
                      <button
                        key={action}
                        className="menu-item"
                        role="menuitem"
                        onClick={() => applyBulkAction(action)}
                      >
                        {actionLabels[action]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="tabs">
              <button className={tab === 'open' ? 'tab active' : 'tab'} onClick={() => switchTab('open')}>
                <GitPullRequestIcon /> {counts.open} Open
              </button>
              <button
                className={tab === 'closed' ? 'tab active' : 'tab'}
                onClick={() => switchTab('closed')}
              >
                <CheckIcon /> {counts.closed} Closed
              </button>
              <button
                className={tab === 'archived' ? 'tab active' : 'tab'}
                onClick={() => switchTab('archived')}
              >
                <ArchiveIcon /> {counts.archived} Archived
              </button>
            </div>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="empty">No pull requests match this view.</div>
        ) : (
          visible.map((pr) => (
            <div key={pr.id} className={selected.has(pr.id) ? 'row row-selected' : 'row'}>
              <input
                type="checkbox"
                className="checkbox"
                checked={selected.has(pr.id)}
                onChange={() => toggleOne(pr.id)}
                aria-label={`Select pull request ${pr.title}`}
              />
              <StateIcon pr={pr} />
              <div className="row-main">
                <div className="row-title">
                  <a href="#" onClick={(event) => event.preventDefault()}>
                    {pr.title}
                  </a>
                  {pr.ci === 'passing' && <CheckIcon className="ci passing" size={14} />}
                  {pr.ci === 'failing' && <XIcon className="ci failing" size={14} />}
                  {pr.archived && (
                    <span className="archived-badge">
                      <ArchiveIcon size={12} /> Archived
                    </span>
                  )}
                </div>
                <div className="row-meta">
                  #{pr.number} opened {pr.openedAt} by {pr.author} &bull; {pr.reviewStatus}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
