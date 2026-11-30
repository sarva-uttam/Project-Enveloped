// Development-only prototype v7: the hero opening (left entrance, contact, button fall, envelope resting on the right,
// repeating open/play/close cycle) and the right-moving occasion marquee, in the real home-page context. Add ?reset to
// clear the once-per-visit flag and see the entrance again. The live homepage is unchanged.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/layout.css';
import '../styles/components.css';
import '../styles/hero.css';
import '../styles/pages.css';
import '../hero-v7/envelope.css';
import '../hero-v7/opening.css';
import '../hero-v7/marquee.css';
import { headerHtml } from '../ui/header';
import { ICON } from '../ui/icons';
import { collectionRail, storySection } from '../views/sections';
import { envelopeHtml } from '../hero-v7/envelope';
import { mountOpening } from '../hero-v7/opening';
import { marqueeHtml, mountMarquee } from '../hero-v7/marquee';

if (new URLSearchParams(location.search).has('reset')) { try { sessionStorage.removeItem('enveloped.heroOpening'); } catch { /* ignore */ } }

function build(): void {
  document.getElementById('app')!.innerHTML = `${headerHtml()}<main id="main" class="hx7-main">
  <section class="hero hx7" aria-labelledby="hero-title" data-hx7>
    <div class="container hx7__inner">
      <div class="hero__text">
        <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
      </div>
      <div class="hx7__stage" data-hx7-stage aria-hidden="true">
        <div class="hx7__shadow" data-hx7-shadow></div>
        ${envelopeHtml()}
        <div class="hx7__sparks" data-hx7-sparks>${'<i></i>'.repeat(22)}</div>
      </div>
      <p class="hx7__caption" data-hx7-caption>A little world. A special celebration.</p>
      <div class="hx7__actions" data-hx7-actions>
        <span class="hx7__landing" data-hx7-landing aria-hidden="true"></span>
        <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
        <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
      </div>
    </div>
  </section>
  ${marqueeHtml()}
  ${collectionRail()}
  ${storySection()}
</main>`;
  const w = window as unknown as { hx: unknown; mq: unknown };
  // ?static: skip the controller to review the page shown when the script cannot run (compact, no envelope).
  if (new URLSearchParams(location.search).has('static')) return;
  const hero = document.querySelector<HTMLElement>('[data-hx7]')!;
  // Each section after the hero falls as one block in the impact cascade.
  const below = Array.from(document.querySelectorAll<HTMLElement>('#main > *')).filter((el) => el !== hero);
  w.hx = mountOpening(hero, { below });
  w.mq = mountMarquee(document.querySelector<HTMLElement>('[data-mq]')!);
}

// Same localhost review as the site: on a PC the page opens in the 384 × 832 phone frame, with the dev toggle.
const shell = await import('../dev/preview-shell');
await import('../dev/preview-shell.css');
if (shell.shouldShowFrame()) shell.mountFrame();
else { build(); if (shell.isFramed()) shell.mirrorToParent(); else shell.mountDesktopToggle(); }

