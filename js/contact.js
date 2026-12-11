/**
 * Public contact form.
 * Messages are inserted anonymously; RLS restricts reading to site staff.
 */
import { getSupabase } from './supabase-client.js';
import { showToast } from './notifications.js';

export function initializeContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = document.getElementById('contact-submit-btn');
    const name = document.getElementById('contact-name')?.value.trim() || '';
    const email = document.getElementById('contact-email')?.value.trim() || '';
    const message = document.getElementById('contact-message')?.value.trim() || '';

    if (!name || !email || !message) {
      showToast('Please complete all contact fields.', 'warning');
      return;
    }

    if (message.length < 5) {
      showToast('Please enter a slightly longer message.', 'warning');
      return;
    }

    button.disabled = true;
    button.textContent = 'Sending...';
    try {
      const { error } = await getSupabase()
        .from('contact_messages')
        .insert({ name, email, message });

      if (error) throw error;
      form.reset();
      showToast('Your message was sent successfully.', 'success');
    } catch (error) {
      console.error('Contact form submission failed:', error);
      showToast(error.message || 'Could not send your message. Please try again.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = 'Send message';
    }
  });
}
