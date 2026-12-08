/** Everything about projects; a write to one project names `skillProjects/<id>`. */
export const projectsScope = 'skillProjects';
export const projectScope = (id: string) => `${projectsScope}/${id}`;
/** The module's settings; the settings page and a new project's form read them. */
export const settingsScope = `${projectsScope}/settings`;
/** A project's exports; inside the project's scope, so a write to the project reads them again. */
export const projectExportsScope = (id: string) =>
  `${projectScope(id)}/exports`;
