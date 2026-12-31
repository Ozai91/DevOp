import React, { useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { submitToStore, formError } from '../api';

const questions = [
  ['Where can I find my order reference?', 'Your reference appears on the confirmation screen after you submit an order. Include it in your message if you need help.'],
  ['How much does shipping cost?', 'Shipping is $5.99 for orders under $50 and free for orders of $50 or more.'],
  ['Can I change an order?', 'Send us a message with your order reference and the changes you need.'],
];

export const ContactPage = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setStatus('');
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await submitToStore('contact', form);
      setStatus('Your message has been received.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (error) { setStatus(formError(error)); }
    finally { setBusy(false); }
  };
  return (
    <section className="checkout-layout contact-layout">
      <div><span className="section-kicker">CUSTOMER SUPPORT</span><h1>Contact the store</h1>
        <p className="text-muted-foreground">Questions about a comic or an order? Send our team a message.</p></div>
      <div className="checkout-columns">
        <div className="form-panel">
          <h2><MessageCircle size={20} /> Send a message</h2>
          <form onSubmit={submit} className="space-y-4">
            <label className="checkout-field">Full name<Input name="name" autoComplete="name" required value={form.name} onChange={change} /></label>
            <label className="checkout-field">Email address<Input name="email" type="email" autoComplete="email" required value={form.email} onChange={change} /></label>
            <label className="checkout-field">Subject<Input name="subject" required value={form.subject} onChange={change} /></label>
            <label className="checkout-field">Message<Textarea name="message" rows={5} required value={form.message} onChange={change} /></label>
            <Button type="submit" disabled={busy}><Send size={16} /> {busy ? 'Sending…' : 'Send message'}</Button>
            {status && <p role="status">{status}</p>}
          </form>
        </div>
        <aside className="form-panel faq-panel"><h2>Frequently asked questions</h2>
          {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </aside>
      </div>
    </section>
  );
};
