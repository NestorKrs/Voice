export default function ProjectsCard({
  projectList,
  projectCacheCounts,
  getProvider,
  providers,
  recallReason,
  formatDate,
  providerLabel,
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
    <section className="settings-card projects-card">
      <div className="settings-row">
        <div className="row-text"><span className="row-label">Projects</span></div>
        <button type="button" className="btn-primary project-btn" disabled={!!newProjectReason} title={newProjectReason || 'Save the current text and start a new project.'} onClick={newProject}>New project</button>
      </div>
      {projectList.length === 0 ? (
        <div className="footnote">No saved projects yet. A project is saved when you press Start Reading.</div>
      ) : (
        <div className="project-list">
          {projectList.map((record) => {
            const cached = projectCacheCounts[record.id];
            const source = getProvider(providers, record.provider);
            const unavailable = source.id !== record.provider;
            const reason = recallReason(record);
            return (
              <div className="settings-row project-row" key={record.id}>
                <div className="row-text">
                  <span className="row-label">{record.title}</span>
                  <span className="helper">{formatDate(record.savedAt)} · {record.chars} characters · {providerLabel(source)} · {record.voice || 'default voice'}</span>
                  <span className="helper">{unavailable ? 'provider not available' : (cached ? (cached.error ? cached.error : 'audio cached ' + cached.hit + '/' + cached.total) : 'checking...')}</span>
                  {reason ? <span className="helper project-reason">{reason}</span> : null}
                </div>
                <div className="project-actions">
                  <button type="button" className="btn-secondary project-btn" disabled={!!reason} title={reason || 'Replace the current text with this project.'} onClick={() => recallProject(record)}>Recall</button>
                  <button type="button" className="btn-danger project-btn" onClick={() => forgetProject(record)}>Forget</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="project-foot">
        <div className="footnote project-cache-line">Audio cache: {(cacheSize / 1024 / 1024).toFixed(2)} MB</div>
        <div className="project-foot-row">
          <button type="button" className="btn-danger" disabled={!projectList.length} title={projectList.length ? 'Remove every saved project. Audio stays in the cache.' : 'No saved projects to forget.'} onClick={() => startProjectConfirm({ kind: 'forgetAll', id: null })}>Forget all</button>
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
    </section>
  );
}
