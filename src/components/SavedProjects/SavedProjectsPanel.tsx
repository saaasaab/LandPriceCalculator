import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, FolderOpen, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePersistedState2 } from '../../hooks/usePersistedState';
import { useSavedProjects } from '../../hooks/useSavedProjects';
import {
  applyPageInputs,
  asStoredString,
  collectPageInputs,
  formatProjectDate,
  listingHref,
  readSavedProjectSort,
  sortSavedProjects,
  writeSavedProjectSort,
  type SavedProjectSort,
} from '../../utils/projectStorage';
import { EAllStates, EPageNames } from '../../utils/types';
import { routes } from '../Navbar';
import SaveProjectDialog, { SaveProjectMode } from './SaveProjectDialog';
import './SavedProjectsPanel.scss';

const EMPTY_QUERY_PARAMS = new URLSearchParams();

type SavedProjectsPanelProps = {
  page: EPageNames;
  onProjectLoad: () => void;
};

export type SavedProjectsPanelHandle = {
  clearActiveProject: () => void;
};

const NARROW_LAYOUT_QUERY = '(max-width: 1024px)';

const SavedProjectsPanel = forwardRef<SavedProjectsPanelHandle, SavedProjectsPanelProps>(
  ({ page, onProjectLoad }, ref) => {
  const { user, authLoading } = useAuth();
  const [isNarrowLayout, setIsNarrowLayout] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_LAYOUT_QUERY).matches
  );
  const [isExpanded, setIsExpanded] = useState(() => !isNarrowLayout);
  const { projects, isLoading, error, saveProject, updateProject, deleteProject, loadProject } =
    useSavedProjects(page, !!user && !authLoading);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadingProjectId, setLoadingProjectId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sort, setSort] = useState<SavedProjectSort>(readSavedProjectSort);
  const [listingLink, setListingLink] = usePersistedState2(
    page,
    EAllStates.listingLink,
    '',
    EMPTY_QUERY_PARAMS
  );
  const [projectNotes, setProjectNotes] = usePersistedState2(
    page,
    EAllStates.projectNotes,
    '',
    EMPTY_QUERY_PARAMS
  );
  const listingUrl = listingHref(listingLink);

  useImperativeHandle(ref, () => ({
    clearActiveProject: () => setActiveProjectId(null),
  }));

  useEffect(() => {
    const mediaQuery = window.matchMedia(NARROW_LAYOUT_QUERY);
    const handleChange = () => {
      const isNarrow = mediaQuery.matches;
      setIsNarrowLayout(isNarrow);
      if (!isNarrow) {
        setIsExpanded(true);
      }
    };

    handleChange();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const sortedProjects = useMemo(
    () => sortSavedProjects(projects, sort),
    [projects, sort]
  );

  const activeProject = activeProjectId
    ? projects.find((project) => project.id === activeProjectId) ?? null
    : null;

  const handleSortChange = (nextSort: SavedProjectSort) => {
    setSort(nextSort);
    writeSavedProjectSort(nextSort);
  };

  const handleSave = async (title: string, mode: SaveProjectMode) => {
    const inputs = collectPageInputs(page);

    if (mode === 'update' && activeProjectId) {
      await updateProject(activeProjectId, { title, inputs });
      return;
    }

    const project = await saveProject(title, inputs);
    setActiveProjectId(project.id);
  };

  const handleLoad = async (projectId: string) => {
    setLoadingProjectId(projectId);
    setLoadError(null);

    try {
      const project = await loadProject(projectId);
      applyPageInputs(page, project.inputs);
      setListingLink(asStoredString(project.inputs.listingLink));
      setProjectNotes(asStoredString(project.inputs.projectNotes));
      setActiveProjectId(projectId);
      onProjectLoad();
    } catch {
      setLoadError('Could not load project. Please try again.');
    } finally {
      setLoadingProjectId(null);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!window.confirm('Delete this saved project?')) return;

    setDeletingId(projectId);
    try {
      await deleteProject(projectId);
      if (activeProjectId === projectId) {
        setActiveProjectId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const showList = !isNarrowLayout || isExpanded;

  return (
    <aside className={`saved-projects-panel${isNarrowLayout ? ' is-narrow' : ''}${isNarrowLayout && !isExpanded ? ' is-collapsed' : ''}`}>
      <div className="header">
        {isNarrowLayout ? (
          <button
            type="button"
            className="title-row"
            onClick={() => setIsExpanded((current) => !current)}
            aria-expanded={isExpanded}
          >
            <FolderOpen size={18} aria-hidden />
            <h2>Saved Projects</h2>
            <ChevronDown size={16} className={`chevron${isExpanded ? ' is-open' : ''}`} aria-hidden />
          </button>
        ) : (
          <div className="title-row">
            <FolderOpen size={18} aria-hidden />
            <h2>Saved Projects</h2>
          </div>
        )}

        {user ? (
          <button
            type="button"
            className="save-btn"
            onClick={() => setIsDialogOpen(true)}
          >
            <Save size={16} aria-hidden />
            <span>Save</span>
          </button>
        ) : null}
      </div>

      {showList ? (
        !user ? (
          <div className="empty">
            <p>Log in to save and load your project history.</p>
            <Link to={routes.LOGIN}>Log in</Link>
          </div>
        ) : error ? (
          <p className="status error">{error}</p>
        ) : (
          <>
            <div className="project-meta">
              <label className="field">
                <span className="field-label">Listing link</span>
                <div className="listing-row">
                  <input
                    type="text"
                    inputMode="url"
                    value={listingLink}
                    onChange={(event) => setListingLink(event.target.value)}
                    placeholder="https://"
                    autoComplete="off"
                  />
                  {listingUrl ? (
                    <a
                      href={listingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="open-listing"
                      aria-label="Open listing"
                      title="Open listing"
                    >
                      <ExternalLink size={16} aria-hidden />
                    </a>
                  ) : (
                    <span className="open-listing is-disabled" aria-hidden>
                      <ExternalLink size={16} />
                    </span>
                  )}
                </div>
              </label>

              <label className="field">
                <span className="field-label">Notes</span>
                <textarea
                  value={projectNotes}
                  onChange={(event) => setProjectNotes(event.target.value)}
                  placeholder="Deal notes, walkthrough comments, next steps..."
                  rows={4}
                />
              </label>
            </div>

            {isLoading ? (
              <p className="status">Loading projects...</p>
            ) : projects.length === 0 ? (
              <div className="empty">
                <p>No saved projects yet.</p>
                <p>Save your current inputs to build a history for this calculator.</p>
              </div>
            ) : (
              <>
                {loadError ? <p className="status error">{loadError}</p> : null}
                <label className="sort-row">
                  <span>Sort</span>
                  <select
                    value={sort}
                    onChange={(event) => handleSortChange(event.target.value as SavedProjectSort)}
                  >
                    <option value="date-desc">Newest</option>
                    <option value="date-asc">Oldest</option>
                    <option value="name-asc">Name A–Z</option>
                    <option value="name-desc">Name Z–A</option>
                  </select>
                </label>
                <ul className="list">
                  {sortedProjects.map((project) => (
                    <li
                      key={project.id}
                      className={`item ${activeProjectId === project.id ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className="load-btn"
                        onClick={() => handleLoad(project.id)}
                        disabled={loadingProjectId === project.id}
                      >
                        <span className="title">
                          {loadingProjectId === project.id ? 'Loading...' : project.title}
                        </span>
                        <span className="date">
                          {formatProjectDate(project.updatedAt)}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => handleDelete(project.id)}
                        disabled={deletingId === project.id}
                        aria-label={`Delete ${project.title}`}
                      >
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )
      ) : null}

      <SaveProjectDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        activeProject={activeProject}
        onSave={handleSave}
      />
    </aside>
  );
});

SavedProjectsPanel.displayName = 'SavedProjectsPanel';

export default SavedProjectsPanel;
