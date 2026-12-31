import { authorized, openCatalog } from '@/src/lib/project-store';
export async function POST(request: Request) {
  if (!authorized(request))
    return Response.json(
      { error: 'Check your admin password.' },
      { status: 401 },
    );
  try {
    const { title } = await request.json();
    const { projects, save } = await openCatalog();
    const index = projects.findIndex((p) => p.title === title);
    if (index < 0)
      return Response.json({ error: 'Project not found.' }, { status: 404 });
    projects.splice(index, 1);
    return await save('Delete ' + title);
  } catch {
    return Response.json(
      { error: 'Could not delete this project.' },
      { status: 500 },
    );
  }
}
