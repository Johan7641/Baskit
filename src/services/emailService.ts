import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import welcomeTemplateRaw from '../templates/welcomeEmail.html?raw';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderWelcomeEmailHtml(params: {
  firstName: string;
  appUrl?: string;
  unsubscribeUrl?: string;
}): string {
  const safeName = escapeHtml(params.firstName.trim() || 'Chef');
  const safeAppUrl = escapeHtml(
    params.appUrl ?? (typeof window !== 'undefined' ? window.location.origin : 'https://baskit.app'),
  );
  const safeUnsub = escapeHtml(params.unsubscribeUrl ?? '#unsubscribe');
  return welcomeTemplateRaw
    .replaceAll('{{firstName}}', safeName)
    .replaceAll('{{appUrl}}', safeAppUrl)
    .replaceAll('{{unsubscribeUrl}}', safeUnsub);
}

/**
 * Scaffolded welcome email trigger compatible with Firebase's "Trigger Email from Firestore"
 * extension. Writes a document to `/mail` and flips `users/{uid}.welcomeEmailSent = true`.
 * Safe no-op on error so sign-in is never blocked if the extension is not installed yet.
 */
export async function queueWelcomeEmail(params: {
  uid: string;
  to: string;
  firstName: string;
}): Promise<boolean> {
  const cleanEmail = params.to.trim();
  if (!cleanEmail || cleanEmail.endsWith('@phone.baskit.app')) {
    return false;
  }

  const subject = `Welcome to Baskit, ${params.firstName.trim() || 'friend'}!`;
  const html = renderWelcomeEmailHtml({ firstName: params.firstName });
  const text = `Welcome to the Baskit club, ${params.firstName.trim() || 'Chef'}. Plan your first meal at ${
    typeof window !== 'undefined' ? window.location.origin : 'https://baskit.app'
  }. Happy cooking, The Baskit Team.`;

  console.info(`[Email Scaffold] Welcome email queued for ${cleanEmail}`);

  try {
    await addDoc(collection(db, 'mail'), {
      ownerId: params.uid,
      to: cleanEmail,
      message: {
        subject,
        text,
        html,
      },
      createdAt: serverTimestamp(),
    });

    await setDoc(
      doc(db, 'users', params.uid),
      {
        welcomeEmailSent: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  } catch (err) {
    console.warn('[Email Scaffold] Could not write to /mail collection yet:', err);
    return false;
  }
}
