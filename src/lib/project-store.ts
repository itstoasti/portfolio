import fs from 'node:fs/promises';
import { type Entry } from './project';

const path = 'src/data/projects.json';
const contents = 'https://api.github.com/repos/itstoasti/portfolio/contents/';
export const local = process.env.NODE_ENV === 'development';
export { authorized } from './admin-session';

function headers() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Missing project storage credentials');
  return {
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json',
  };
}

export async function commit(
  filename: string,
  content: string,
  message: string,
  sha?: string,
) {
  const result = await fetch(contents + filename, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify({ message, content, sha }),
  });
  if (!result.ok) throw new Error('Could not save project data.');
}

export async function openCatalog() {
  let projects: Entry[];
  let sha: string | undefined;
  if (local) projects = JSON.parse(await fs.readFile(path, 'utf8'));
  else {
    const result = await fetch(contents + path, {
      headers: headers(),
      cache: 'no-store',
    });
    if (!result.ok) throw new Error('Could not load projects.');
    const remote = await result.json();
    projects = JSON.parse(Buffer.from(remote.content, 'base64').toString());
    sha = remote.sha;
  }
  async function save(message: string) {
    const json = JSON.stringify(projects, null, 2) + '\n';
    if (local) await fs.writeFile(path, json);
    else await commit(path, Buffer.from(json).toString('base64'), message, sha);
    return Response.json({ success: true, localOnly: local, projects });
  }
  return { projects, save };
}
