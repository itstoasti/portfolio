import { POST } from '../import/route';

// Older versions of the editor used a GET endpoint for GitHub only.
export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get('url');
  if (!url || !/^https:\/\/(www\.)?github\.com\//i.test(url))
    return Response.json(
      { error: 'Expected a GitHub repository.' },
      { status: 400 },
    );
  return POST(
    new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ url }),
    }),
  );
}
