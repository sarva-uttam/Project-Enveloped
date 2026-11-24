import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons, whatsappLink } from '../ui/enquiry';
import { ICON } from '../ui/icons';

export function customView(): View {
  return {
    title: 'Custom request',
    description: 'Ask Enveloped for an interactive invitation or wish that is not in the collection.',
    html: `<section class="page-head page-head--feature">
      <div class="container">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Custom request</span></nav>
        <h1>A design made for your celebration</h1>
        <p class="lead">If nothing in the collection fits your occasion, tell us what you imagine. We design custom settings personally, so every request starts with a conversation.</p>
        <div class="hero__actions">
          <button type="button" class="btn btn--primary btn--lg" data-enquire>${ICON.envelope}Start a custom request</button>
          ${whatsappLink({ templateName: null, custom: true }, 'Discuss on WhatsApp', 'btn btn--whatsapp btn--lg')}
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <ul class="feature-grid feature-grid--3" data-stagger>
          <li class="feature"><span class="feature__icon">${ICON.sparkle}</span><h3>Share your idea</h3><p>The occasion, the feeling you want, and the kind of place your guests could step into.</p></li>
          <li class="feature"><span class="feature__icon">${ICON.pencil}</span><h3>Add a sketch if you like</h3><p>A simple top-down drawing of the space you imagine helps. It is a reference for us, not a technical plan.</p></li>
          <li class="feature"><span class="feature__icon">${ICON.chat}</span><h3>We review it together</h3><p>We look at what is possible, how the camera would move and what it means for price and timing, then agree it with you.</p></li>
        </ul>
        <div class="callout callout--wide" data-reveal>
          <p><strong>Custom work is quoted individually.</strong> Nothing is ordered until we have discussed your request and you have agreed the scope and quote.</p>
        </div>
      </div>
    </section>`,
    mount(root) {
      bindEnquiryButtons(root, () => ({ templateName: null, custom: true }));
      revealIn(root);
    },
  };
}
