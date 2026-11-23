// WhatsApp RSVP (Step 8): number handling, validation and the encoded message; nothing is sent by the page.
import { describe, expect, test } from 'vitest';
import { replyMessage, validateReply, waNumber, whatsappUrl } from '../src/experiments/christmas-action/ui/rsvp';

describe('WhatsApp RSVP', () => {
  test('host number: formatting is stripped; missing or unusable numbers give no link', () => {
    expect(waNumber('+230 59219524')).toBe('23059219524');
    expect(waNumber(null)).toBeNull();
    expect(waNumber('')).toBeNull();
    expect(waNumber('12 34')).toBeNull();
    expect(whatsappUrl(null, 'T', { name: 'Ana', attending: true, party: 2 })).toBeNull();
  });

  test('validation: name, a choice, and a party size of 1..20 when attending', () => {
    expect(validateReply({ name: ' ', attending: true, party: 1 })).toMatch(/name/);
    expect(validateReply({ name: 'Ana', attending: null, party: 1 })).toMatch(/attend/);
    expect(validateReply({ name: 'Ana', attending: true, party: 0 })).toMatch(/party/);
    expect(validateReply({ name: 'Ana', attending: true, party: 2.5 })).toMatch(/party/);
    expect(validateReply({ name: 'Ana', attending: false, party: 0 })).toBeNull();
    expect(whatsappUrl('+230 59219524', 'T', { name: '', attending: true, party: 1 })).toBeNull();
  });

  test('the message carries the event title and the reply, and is URL-encoded', () => {
    const r = { name: 'Zoë & Raj', attending: true, party: 3 };
    expect(replyMessage('A Christmas invitation', r)).toBe('RSVP: A Christmas invitation\nName: Zoë & Raj\nAttending: yes, party of 3 (including me)');
    const url = whatsappUrl('+230 59219524', 'A Christmas invitation', r)!;
    expect(url.startsWith('https://wa.me/23059219524?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(replyMessage('A Christmas invitation', r));
    expect(url).not.toMatch(/[ \n]/);
    expect(replyMessage('T', { name: 'Ana', attending: false, party: 4 })).toMatch(/Attending: no/);
  });
});
