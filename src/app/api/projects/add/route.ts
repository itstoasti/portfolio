import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { validateIcon } from '@/src/lib/icon-art';
import { kinds, validDocument } from '@/src/lib/legal';
import { https, slugify, projectSlug } from '@/src/lib/project';

import {
  authorized,
  commit,
  local,
  openCatalog,
} from '@/src/lib/project-store';

async function saveArtwork(src: string, bytes: Buffer, title: string) {
  const imagePath = 'public' + src;
  if (local) {
    await fs.mkdir(path.dirname(imagePath), { recursive: true });
    await fs.writeFile(imagePath, bytes, { flag: 'wx' });
  } else {
    await commit(
      imagePath,
      bytes.toString('base64'),
      'Add artwork for ' + title,
    );
  }
}

export function PATCH(request: Request) {
  return saveEntry(request, true);
}
export function POST(request: Request) {
  return saveEntry(request, false);
}
async function saveEntry(request: Request, patch: boolean) {
  if (!authorized(request))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { projects, save } = await openCatalog();
    const target = patch
      ? projects.find((item) => projectSlug(item) === body.slug)
      : undefined;
    if (patch && !target)
      return NextResponse.json({ error: 'Unknown project.' }, { status: 404 });
    if (patch) {
      const allowed = [
        'description',
        'headline',
        'section',
        'features',
        'screens',
        'imageSrc',
        'appStore',
        'playStore',
        'link',
        'privacy',
        'terms',
      ];
      if (
        !body.changes ||
        !Object.keys(body.changes).length ||
        Object.keys(body.changes).some((key) => !allowed.includes(key)) ||
        Object.entries(body.changes).some(([key, value]) => {
          if (key === 'privacy' || key === 'terms' || key === 'screens')
            return false;
          if (key === 'headline')
            return (
              !Array.isArray(value) ||
              value.length > 2 ||
              value.some((v) => typeof v !== 'string')
            );
          if (key === 'features')
            return (
              !Array.isArray(value) ||
              value.some(
                (v) =>
                  !Array.isArray(v) ||
                  v.length !== 2 ||
                  v.some((t) => typeof t !== 'string'),
              )
            );
          return typeof value !== 'string';
        })
      )
        return NextResponse.json(
          { error: 'Check the landing page changes.' },
          { status: 400 },
        );
    }
    const { base64Image, imageFilename, originalTitle, ...project } = patch
      ? { ...target, ...body.changes, originalTitle: target?.title }
      : body;
    for (const key of kinds) {
      if (project[key] != null && !validDocument(project[key]))
        return NextResponse.json(
          { error: 'Provide document text or an HTTPS link.' },
          { status: 400 },
        );
    }
    delete project.code;
    delete project.status;
    project.archived = project.archived === true;
    if (
      project.screens !== undefined &&
      (!Array.isArray(project.screens) ||
        project.screens.some(
          (screen: { src: string; alt: string }) =>
            typeof screen?.alt !== 'string' ||
            typeof screen.src !== 'string' ||
            (!/^\/(?!\/)/.test(screen.src) && !https(screen.src)),
        ))
    )
      return NextResponse.json(
        { error: 'Check the screenshot URLs.' },
        { status: 400 },
      );
    project.title = project.title?.trim();
    project.slug = slugify(project.slug || project.title || '');
    if (!project.title || !project.slug || !project.description?.trim())
      return NextResponse.json(
        { error: 'Add a title, slug and description.' },
        { status: 400 },
      );
    if (project.platform !== 'web') delete project.link;
    if (!['mobile', 'both'].includes(project.platform)) {
      delete project.playStore;
      delete project.appStore;
    }
    if (
      (project.link && !https(project.link)) ||
      (project.playStore && !https(project.playStore, 'play.google.com')) ||
      (project.appStore && !https(project.appStore, 'apps.apple.com'))
    ) {
      return NextResponse.json(
        { error: 'Check the HTTPS app or store address.' },
        { status: 400 },
      );
    }
    for (const src of [project.imageSrc, project.iconSrc]) {
      if (src && !/^\/(?!\/)/.test(src) && !https(src))
        return NextResponse.json(
          { error: 'Use an image path starting with / or an HTTPS URL.' },
          { status: 400 },
        );
    }
    if (
      base64Image &&
      !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(png|jpg|jpeg|webp|avif|gif)$/i.test(
        imageFilename,
      )
    )
      return NextResponse.json(
        { error: 'Use a PNG, JPEG, WebP, AVIF or GIF file.' },
        { status: 400 },
      );

    const index = projects.findIndex((p) => p.title === originalTitle);
    for (const key of kinds) {
      if (index >= 0 && !(key in project)) project[key] = projects[index][key];
      if (project[key] == null) delete project[key];
    }
    if (originalTitle && index < 0)
      return NextResponse.json(
        { error: 'Project changed. Refresh before saving.' },
        { status: 409 },
      );
    if (
      projects.some(
        (p, i) =>
          i !== index &&
          (p.title === project.title ||
            slugify(p.slug || p.title) === project.slug),
      )
    )
      return NextResponse.json(
        { error: 'This title or page URL is already in use.' },
        { status: 409 },
      );

    if (target) {
      for (const key of Object.keys(body.changes)) {
        if (key in project) Object.assign(target, { [key]: project[key] });
        else if (key === 'terms' || key === 'privacy') delete target[key];
        else
          return NextResponse.json(
            { error: 'Link does not match the app platform.' },
            { status: 400 },
          );
      }
      return save('Update landing page for ' + target.title);
    }
    if (project.shelfIcon !== undefined) {
      const src = project.shelfIcon?.src;
      const previous = projects[index]?.shelfIcon;
      if (previous && src === previous.src) {
        project.shelfIcon = previous;
      } else {
        const bytes = await validateIcon(src).catch(() => null);
        if (!bytes)
          return NextResponse.json(
            { error: 'Choose a valid icon preview.' },
            { status: 400 },
          );
        project.shelfIcon = {
          src: '/projects/icon-' + randomUUID() + '.webp',
          cutout: project.shelfIcon.cutout === true,
          originalPalette: project.shelfIcon.originalPalette,
        };
        await saveArtwork(project.shelfIcon.src, bytes, project.title);
      }
    }
    if (base64Image) {
      const content = base64Image.split(',').pop();
      project.imageSrc = '/projects/' + imageFilename;
      await saveArtwork(
        project.imageSrc,
        Buffer.from(content, 'base64'),
        project.title,
      );
    }
    if (index < 0) projects.push(project);
    else projects[index] = project;
    return await save('Update ' + project.title);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Could not save the project. Check the server log.' },
      { status: 500 },
    );
  }
}
