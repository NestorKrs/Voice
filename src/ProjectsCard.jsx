export default function ProjectsCard({
  projectList,
  projectCacheCounts,
  providers,
  getProvider,
  recallReason,
  formatDate,
  recallProject,
  forgetProject,
  cacheSize,
  startProjectConfirm,
  forgetAllProjects,
  handleClearCache,
  projectConfirm,
  cancelProjectConfirm,
  newProjectReason,
  newProject,
}) {
  return (
    <>
      <button type="button" className="btn-secondary project-btn" disabled={!!newProjectReason} title={newProjectReason || undefined} onClick={newProject}>New project</button>
      {projectList.length === 0 ? (
        <div className="footnote">No saved projects yet. A project is saved when you press Narrate.</div>
      ) : (
        <div className="project-list">
          {projectList.map((record) => {
            const cached = projectCacheCounts[record.id];
            const reason = recallReason(record);
            return (
              <div className="project-row" key={record.id}>
                <span className="project-title" title={record.title}>{record.title}</span>
                <div className="project-meta">{record.chars} characters · {record.voice || 'default voice'}</div>
                <div className="project-meta">{formatDate(record.savedAt)} · {cached ? (cached.error ? `cache error: ${cached.error}` : `${cached.hit}/${cached.total} cached`) : ' · checking...'}</div>
                {reason ? <span className="helper project-reason">{reason}</span> : null}
                <div className="project-actions">
                  <button type="button" className="library-row-button" disabled={!!reason} title={reason || undefined} onClick={() => recallProject(record)}>Recall</button>
                  <button type="button" className="btn-danger project-forget" aria-label="Forget project" title="Forget project" onClick={() => forgetProject(record)}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="project-foot">
        <div className="footnote project-cache-line">Audio cache: {(cacheSize / 1024 / 1024).toFixed(2)} MB</div>
        <div className="project-foot-row">
          <button type="button" className="btn-danger" disabled={!projectList.length} title={projectList.length ? undefined : 'Nothing to forget'} onClick={() => startProjectConfirm({ kind: 'forgetAll', id: null })}>Forget all</button>
          <button type="button" className="btn-danger" onClick={handleClearCache}>Clear cache</button>
        </div>
        <div className="footnote projects-note" data-project-confirm="">
          {projectConfirm && projectConfirm.kind === 'forgetAll' ? (
            <span className="project-confirm">
              <span className="helper">{'Forget all ' + projectList.length + ' projects? Audio stays in the cache.'}</span>
              <button type="button" className="btn-danger project-btn" onClick={forgetAllProjects}>Forget all</button>
              <button type="button" className="btn-secondary project-btn" onClick={cancelProjectConfirm}>Keep</button>
            </span>
          ) : 'Stored in this browser only.'}
        </div>
      </div>
    </>
  );
}