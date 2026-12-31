import { authorized } from '@/src/lib/project-store';
import { importProject } from '@/src/lib/import/project';
import { ImportError } from '@/src/lib/import/public-page';

export async function POST(request: Request) {
  if (!authorized(request))
    return Response.json(
      { error: 'Check your admin password.' },
      { status: 401 },
    );
  const body = await request.json().catch(() => null);
  if (typeof body?.url !== 'string')
    return Response.json({ error: 'Paste one link.' }, { status: 400 });
  try {
    return Response.json(await importProject(body.url));
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof ImportError
            ? error.message
            : 'Couldn’t read that page. Try the full public link or add the project manually.',
      },
      { status: 422 },
    );
  }
}
