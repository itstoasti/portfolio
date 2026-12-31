import Image from 'next/image';
import type { CSSProperties } from 'react';
import type { App } from '@/src/lib/project';
export function colors(app: App) {
  const [wash, tint, accent] = app.palette;
  return {
    '--wash': wash,
    '--tint': tint,
    '--accent': accent,
  } as CSSProperties;
}

export function Icon({ app }: { app: App }) {
  const src = app.shelfIcon?.src || app.iconSrc || app.imageSrc;
  return (
    <span className="art" aria-hidden="true">
      {app.shelfIcon || app.iconSrc || app.icon === undefined ? (
        src ? (
          <Image
            className={app.shelfIcon?.cutout ? 'custom cutout' : 'custom'}
            src={src}
            width={320}
            height={320}
            alt=""
            unoptimized
          />
        ) : (
          <span className="initial">{app.title[0]}</span>
        )
      ) : (
        <i className={'piece p' + app.icon} />
      )}
    </span>
  );
}
