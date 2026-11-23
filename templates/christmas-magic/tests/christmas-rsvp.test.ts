// Response card by WhatsApp (Steps 8 and 5): number handling, presets, validation, guest allowance and the encoded
// message (nothing is sent by the page); and the music volume fade ramp.
import { describe, expect, test } from 'vitest';
import { INVITATION_CARD, WISH_CARD, replyMessage, validateReply, waNumber, whatsappUrl, type RsvpReply } from '../src/experiments/christmas-action/ui/rsvp';
import { VolumeFade } from '../src/experiments/christmas-action/ui/music';
import { CHRISTMAS_UI } from '../src/experiments/christmas-action/config';

const R = (o: Partial<RsvpReply>): RsvpReply => ({ name: 'Ana', attending: true, party: 1, message: '', ...o });
const decode = (url: string): string => decodeURIComponent(url.split('?text=')[1]);

describe('response card', () => {
  test('host number: formatting is stripped; missing or unusable numbers give no link', () => {
    expect(waNumber('+230 5000 0000')).toBe('23050000000');
    expect(waNumber(null)).toBeNull();
    expect(waNumber('12 34')).toBeNull();
    expect(whatsappUrl(null, 'T', R({ party: 2 }))).toBeNull();
  });

  test('invitation preset: heading, labels, attendance + party fields, no message field, no preselected answer', () => {
    expect(INVITATION_CARD.heading).toBe('Will you join us?');
    expect(INVITATION_CARD.labels).toMatchObject({ accept: 'Joyfully accept', decline: 'Regretfully decline', party: 'Number attending, including you', submit: 'Continue in WhatsApp', helper: 'Your reply opens in WhatsApp. Press Send there to deliver it.' });
    expect(INVITATION_CARD.fields).toEqual({ attendance: true, party: true, message: false });
    expect(INVITATION_CARD.deadline).toBeUndefined();
    expect(CHRISTMAS_UI.rsvp).toMatchObject({ kind: 'whatsapp', card: INVITATION_CARD });
    // the host number comes only from the ignored .env.local (never committed)
    expect((CHRISTMAS_UI.rsvp as { number: string | null }).number).toBe(import.meta.env.VITE_RSVP_WHATSAPP?.trim() || null);
    expect(validateReply(R({ attending: null }))).toMatch(/attend/);
  });

  test('validation: name, a choice, and the number attending within the guest allowance', () => {
    expect(validateReply(R({ name: ' ' }))).toMatch(/name/);
    expect(validateReply(R({ party: 0 }))).toMatch(/1 to 20/);
    expect(validateReply(R({ party: 2.5 }))).toMatch(/number attending/);
    expect(validateReply(R({ attending: false, party: 0 }))).toBeNull();
    const four = { ...INVITATION_CARD, guestAllowance: 4 };
    expect(validateReply(R({ party: 4 }), four)).toBeNull();
    expect(validateReply(R({ party: 5 }), four)).toMatch(/1 to 4/);
    expect(whatsappUrl('+230 5000 0000', 'T', R({ party: 5 }), four)).toBeNull();
  });

  test('invitation message: title and reply, URL-encoded; decline omits the party; absent title omitted', () => {
    const r = R({ name: 'Zoë & Raj', party: 3 });
    expect(replyMessage('A Christmas invitation', r)).toBe('RSVP: A Christmas invitation\nName: Zoë & Raj\nAttending: yes, party of 3 (including me)');
    const url = whatsappUrl('+230 5000 0000', 'A Christmas invitation', r)!;
    expect(url.startsWith('https://wa.me/23050000000?text=')).toBe(true);
    expect(decode(url)).toBe(replyMessage('A Christmas invitation', r));
    expect(url).not.toMatch(/[ \n]/);
    expect(replyMessage('T', R({ attending: false, party: 4 }))).toBe('RSVP: T\nName: Ana\nAttending: no, sorry I cannot attend');
    expect(replyMessage('', R({}))).toBe('Name: Ana\nAttending: yes, party of 1 (including me)');
    const withMsg = { ...INVITATION_CARD, fields: { ...INVITATION_CARD.fields, message: true } };
    expect(replyMessage('T', R({ message: '  See you!  ' }), withMsg)).toMatch(/\nMessage: See you!$/);
    expect(replyMessage('T', R({ message: '' }), withMsg)).not.toMatch(/Message/);
  });

  test('wish preset: name and message only, no attendance or party size', () => {
    expect(WISH_CARD.heading).toBe('Send a message');
    expect(WISH_CARD.fields).toEqual({ attendance: false, party: false, message: true });
    expect(validateReply(R({ attending: null, message: '' }), WISH_CARD)).toMatch(/message/);
    const r = R({ attending: null, party: 0, message: 'Joyeux Noël & love' });
    expect(validateReply(r, WISH_CARD)).toBeNull();
    const url = whatsappUrl('+230 5000 0000', 'A Christmas wish', r, WISH_CARD)!;
    expect(decode(url)).toBe('Message: A Christmas wish\nName: Ana\nMessage: Joyeux Noël & love');
    expect(decode(url)).not.toMatch(/Attending|party/);
  });
});

describe('music fades (scene clock)', () => {
  const m = CHRISTMAS_UI.music;
  test('configured levels: 25% full, half (12.5%) while reading; 2 s in, 1.5 s down', () => {
    expect(m.volume).toBe(0.25); expect(m.fadeIn).toBe(2);
    expect(m.reading).toEqual({ level: 0.5, fade: 1.5 });
  });
  test('initial fade from silence to full, then the reading fade to half; paused (dt 0) freezes it', () => {
    const f = new VolumeFade(0);
    f.start(m.volume, m.fadeIn);
    f.tick(1); expect(f.value).toBeCloseTo(0.125);
    f.tick(0); f.tick(0); expect(f.value).toBeCloseTo(0.125);   // Pause / hidden tab: no progress
    f.tick(1.5); expect(f.value).toBeCloseTo(0.25); expect(f.active).toBe(false);
    f.start(m.volume * m.reading.level, m.reading.fade);
    f.tick(0.75); expect(f.value).toBeCloseTo(0.1875);
    f.tick(5); expect(f.value).toBeCloseTo(0.125);
  });
  test('reset cancels a running fade (Replay restarts from silence)', () => {
    const f = new VolumeFade(0); f.start(0.25, 2); f.tick(0.5);
    f.set(0); f.tick(1); expect(f.value).toBe(0); expect(f.active).toBe(false);
    f.start(0.25, 2); f.tick(2); expect(f.value).toBeCloseTo(0.25);
  });
});
