import { authorized, openCatalog } from '@/src/lib/project-store';
import { activeFirst, projectSlug } from '@/src/lib/project';
import projects from '@/src/data/projects.json';

export async function GET(request: Request) {
  if (
    !request.headers.has('x-admin-password') &&
    !request.headers.has('x-admin-session')
  )
    return Response.json(projects);
  if (!authorized(request))
    return Response.json(
      { error: 'Check your admin password.' },
      { status: 401 },
    );
  try {
    return Response.json((await openCatalog()).projects);
  } catch {
    return Response.json(
      { error: 'Could not read the latest project list.' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!authorized(request))
    return Response.json(
      { error: 'Check your admin password.' },
      { status: 401 },
    );
  try {
    const { slug, archived, order, previous } = await request.json();
    if (order !== undefined) {
      if (
        !Array.isArray(order) ||
        !Array.isArray(previous) ||
        new Set(order).size !== order.length
      )
        return Response.json(
          { error: 'Invalid project order.' },
          { status: 400 },
        );
      const { projects, save } = await openCatalog();
      const current = activeFirst(projects);
      const bySlug = new Map(current.map((p) => [projectSlug(p), p]));
      if (
        previous.length !== current.length ||
        current.some(
          (p, i) =>
            previous[i]?.slug !== projectSlug(p) ||
            previous[i]?.archived !== !!p.archived,
        )
      )
        return Response.json(
          {
            error:
              'Projects have changed. Refresh the editor before reordering.',
          },
          { status: 409 },
        );
      if (
        order.length !== current.length ||
        order.some(
          (key, i) =>
            !bySlug.has(key) ||
            !!bySlug.get(key)?.archived !== !!current[i].archived,
        )
      )
        return Response.json(
          { error: 'Keep active projects above archived projects.' },
          { status: 400 },
        );

      // Keep archive slots intact so a later restore retains the original placement.
      let active = 0;
      let inactive = current.filter((p) => !p.archived).length;
      projects.forEach((p, i) => {
        projects[i] = bySlug.get(order[p.archived ? inactive++ : active++])!;
      });
      return await save('Reorder projects');
    }
    if (typeof archived !== 'boolean')
      return Response.json(
        { error: 'Invalid archive status.' },
        { status: 400 },
      );
    const { projects, save } = await openCatalog();
    const project = projects.find((p) => projectSlug(p) === slug);
    if (!project)
      return Response.json(
        { error: 'Refresh the editor and try again.' },
        { status: 404 },
      );
    project.archived = archived;
    return await save((archived ? 'Archive ' : 'Restore ') + project.title);
  } catch {
    return Response.json(
      { error: 'Could not update the project list.' },
      { status: 500 },
    );
  }
}
