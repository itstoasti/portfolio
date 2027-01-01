import '@fontsource/fredoka/latin-700.css';
import settings from '@/src/data/settings.json';
import { publicProfiles } from '@/src/lib/socials';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { catalog, contact } from '@/src/lib/catalog';
import { Shell, AppTiles } from '@/src/components/shelf/Shelf';

export default function Home() {
  return (
    <Shell home>
      <section className="sky">
        <h1>
          I make <span>stuff.</span>
        </h1>
        <AppTiles apps={catalog.slice(0, 4)} featured />
        <Link href="/projects" className="all">
          All projects <ArrowUpRight />
        </Link>
        <div className="clouds" />
      </section>
      <section id="about">
        <figure className="photo">
          <Image
            src="/assets/me.jpg"
            alt="Dean Fields"
            width={682}
            height={1024}
          />
          <Image
            className="sig"
            src="/assets/signature-dark.png"
            width={512}
            height={256}
            alt=""
          />
        </figure>
        <div>
          <h2>
            Hey, I’m <span>Dean.</span>
          </h2>
          <p>
            Astronaut, Accountant, Doctor, Lawyer, Investment Banker and CEO -
            I&apos;m none of these things. I like building stuff online though.
          </p>
          <div className="social">
            {publicProfiles(settings).map((link) => (
              <a key={link.id} href={link.url}>
                {link.platform === 'Twitter/X' ? 'X' : link.platform} ↗
              </a>
            ))}
            <a href={'mailto:' + contact}>Email ↗</a>
          </div>
        </div>
      </section>
    </Shell>
  );
}
