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
        <p class="eyebrow">Custom request</p>
        <h1>A design made for <em>your celebration.</em></h1>
        <p class="lead">Nothing in the collection fits? Tell us what you imagine. Every custom design starts with a conversation.</p>
        <div class="hero__actions">
          <button type="button" class="btn btn--primary btn--lg" data-enquire>${ICON.envelope}Start a custom request</button>
          ${whatsappLink({ templateName: null, custom: true }, 'Discuss on WhatsApp', 'btn btn--whatsapp btn--lg')}
        </div>
      </div>
    </section>
    <section class="section section--flush">
      <div class="container">
        <ol class="custom-steps" data-stagger>
          <li><h3>Share your idea</h3><p>The occasion, the feeling you want, and the kind of place your guests could step into.</p></li>
          <li><h3>Add a sketch if you like</h3><p>A simple top-down drawing of the space helps. It is a reference, not a technical plan.</p></li>
          <li><h3>We review it together</h3><p>What is possible, how the camera would move, and what it means for price and timing. Then we agree it with you.</p></li>
        </ol>
        <p class="callout callout--wide" data-reveal><strong>Quoted individually.</strong> Nothing is ordered until you have agreed the scope and price.</p>
      </div>
    </section>`,
    mount(root) {
      bindEnquiryButtons(root, () => ({ templateName: null, custom: true }));
      revealIn(root);
    },
  };
}
