// Development-only prototype v3: the scroll-triggered entrance in the real home-page opening. Add ?reset to clear
// the once-per-visit flag and see the entrance again.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/layout.css';
import '../styles/components.css';
import '../styles/hero.css';
import '../styles/pages.css';
import '../hero-scene/scene.css';
import '../hero-scene/entrance.css';
import { headerHtml } from '../ui/header';
import { ICON } from '../ui/icons';
import { collectionRail, occasionStrip, storySection } from '../views/sections';
// storySection is the existing site section below the hero (unchanged), included for realistic scrolling.
import { sceneHtml } from '../hero-scene/scene';
import { mountEntrance } from '../hero-scene/entrance';

if (new URLSearchParams(location.search).has('reset')) { try { sessionStorage.removeItem('enveloped.heroEntrance'); } catch { /* ignore */ } }

function build(): void {
document.getElementById('app')!.innerHTML = `${headerHtml()}<main id="main">
  <section class="hero hx" aria-labelledby="hero-title" data-hx>
    <div class="container hx__inner">
      <div class="hero__text">
        <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
        <p class="hero__lead">Interactive 3D invitations for celebrations in Mauritius, opened through a simple link.</p>
      </div>
      <div class="hx__row" data-hx-row>
        <div class="hx__slot" data-hx-slot>${sceneHtml({ film: true, plain: true, cls: 'hs-stage--slot' })}</div>
        <div class="hx__words" data-hx-words>
          <p class="hx__words-title">A little world inside.</p>
          <p class="hx__words-text">Invitations and wishes that open into an experience.</p>
          <p class="hx__caption">Illustrative scene · temporary artwork</p>
        </div>
      </div>
      <div class="hero__actions hx__actions" data-hx-actions>
        <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
        <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
      </div>
    </div>
    <div class="hx__layer" data-hx-layer aria-hidden="true" hidden><div class="hx__cast" data-hx-cast></div>${sceneHtml({ plain: true })}<div class="hx__sparks" data-hx-sparks>${'<i></i>'.repeat(12)}</div></div>
    ${occasionStrip()}
  </section>
  ${collectionRail()}
  ${storySection()}
</main>`;
const hero = document.querySelector<HTMLElement>('[data-hx]')!;
(window as unknown as { hx: unknown }).hx = mountEntrance(hero);
}

// Same localhost review as the site: on a PC the page opens in the 384 × 832 phone frame, with the dev toggle.
const shell = await import('../dev/preview-shell');
await import('../dev/preview-shell.css');
if (shell.shouldShowFrame()) shell.mountFrame();
else { build(); if (shell.isFramed()) shell.mirrorToParent(); else shell.mountDesktopToggle(); }
