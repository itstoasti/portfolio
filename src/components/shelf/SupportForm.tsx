'use client';

import { record } from './Traffic';
import { useState, type FormEvent } from 'react';
import { CircleCheck, Send } from 'lucide-react';
import {
  topics,
  messageLimit,
  emailLimit,
  supportEmail,
} from '@/src/lib/support';

type Props = { slug: string; title: string; direct: boolean; contact: string };

export function SupportForm({ slug, title, direct, contact }: Props) {
  const [state, setState] = useState<
    'idle' | 'pending' | 'sent' | 'failed' | 'limited' | 'draft'
  >('idle');
  const pending = state === 'pending';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get('email')).trim();
    const message = String(fields.get('message')).trim();
    const topic = String(fields.get('topic'));
    const input = form.elements.namedItem('message') as HTMLTextAreaElement;
    if (!message) {
      input.setCustomValidity('Please enter a message.');
      input.reportValidity();
      return;
    }
    if (!direct) {
      const mail = supportEmail(title, topic, email, message);
      record('draft:' + slug);
      setState('draft');
      window.location.href =
        'mailto:' +
        contact +
        '?subject=' +
        encodeURIComponent(mail.subject) +
        '&body=' +
        encodeURIComponent(mail.text);
      return;
    }
    setState('pending');
    try {
      const response = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          email,
          topic,
          message,
          website: fields.get('website'),
        }),
      });
      if (response.status === 429) return setState('limited');
      if (!response.ok || !(await response.json()).sent)
        return setState('failed');
      form.reset();
      setState('sent');
    } catch {
      setState('failed');
    }
  }

  if (state === 'sent')
    return (
      <div className="support-success">
        <CircleCheck size={38} aria-hidden="true" />
        <h3 role="status">Message sent to {title} support.</h3>
        <button type="button" onClick={() => setState('idle')}>
          Send another message
        </button>
      </div>
    );

  return (
    <form
      className="support-form"
      aria-label={title + ' support'}
      method="post"
      onSubmit={submit}
      aria-busy={pending}
    >
      <label>
        Your email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          maxLength={emailLimit}
          readOnly={pending}
        />
      </label>
      <label>
        Topic
        <select name="topic" disabled={pending}>
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </label>
      <label>
        How can I help?
        <textarea
          name="message"
          placeholder={'Tell me what’s happening in ' + title + '…'}
          required
          rows={4}
          maxLength={messageLimit}
          readOnly={pending}
          onInput={(e) => e.currentTarget.setCustomValidity('')}
        />
      </label>
      <label hidden>
        Leave this blank
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button type="submit" className="action" disabled={pending}>
        {pending ? 'Sending…' : direct ? 'Send message' : 'Open email draft'}{' '}
        <Send size={17} aria-hidden="true" />
      </button>
      {!direct && (
        <p role="status">
          {state === 'draft'
            ? 'Send the draft in your email app. If it didn’t open, email ' +
              contact +
              '.'
            : 'You’ll review and send this in your email app.'}
        </p>
      )}
      {state === 'failed' && (
        <p role="alert">
          I couldn’t confirm your message was sent. Try again or email {contact}
          .
        </p>
      )}
      {state === 'limited' && (
        <p role="alert">
          Too many requests. Please try again in a few minutes.
        </p>
      )}
    </form>
  );
}
