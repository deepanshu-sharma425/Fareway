const ADDRESS = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 8000;

export interface Email {
  to: { name: string; email: string };
  subject: string;
  text: string;
}

type Send = (email: Email) => Promise<boolean>;

/** Sends an email with Brevo. false when Brevo did not take it. */
export function createMailer(key: string, sender: string, ask: typeof fetch = fetch): Send {
  return async ({ to, subject, text }) => {
    try {
      const response = await ask(ADDRESS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-key': key },
        body: JSON.stringify({
          sender: { name: 'Fareway', email: sender },
          to: [to],
          subject,
          textContent: text,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return true;
      // The reason has no code and no address in it, such as "Sender is invalid".
      const problem = (await response.json().catch(() => null)) as { code?: string } | null;
      console.error(`Brevo said ${response.status} ${problem?.code ?? ''}`);
      return false;
    } catch {
      console.error('Brevo did not answer');
      return false;
    }
  };
}

/** null until both values are in the settings. */
export function getMailer(): Send | null {
  const key = process.env.BREVO_API_KEY?.trim();
  const sender = process.env.BREVO_SENDER?.trim();
  if (key && sender) return createMailer(key, sender);
  if (process.env.NODE_ENV !== 'development') return null;
  // On your own computer the email shows in the terminal, so everything can be tried without Brevo.
  return async ({ subject, text }) => {
    console.log(`Email, not sent because BREVO_API_KEY is empty: ${subject}\n${text}`);
    return true;
  };
}

const TEXTS = {
  en: (name: string, code: string): Omit<Email, 'to'> => ({
    subject: `${code} is your Fareway code`,
    text: `Hello ${name},

your code for a new Fareway password is

${code}

Type it in the app within 15 minutes. Nobody from Fareway will ever ask you for it.

You did not ask for a new password? Then you can ignore this email. Your password stays the same.

Fareway`,
  }),
  hi: (name: string, code: string): Omit<Email, 'to'> => ({
    subject: `${code} आपका Fareway कोड है`,
    text: `नमस्ते ${name},

नए Fareway पासवर्ड के लिए आपका कोड है

${code}

इसे 15 मिनट के अंदर ऐप में लिखें। Fareway से कोई भी आपसे यह कोड कभी नहीं माँगेगा।

आपने नया पासवर्ड नहीं माँगा था? तो इस ईमेल को छोड़ दें। आपका पासवर्ड वही रहेगा।

Fareway`,
  }),
};

export const codeEmail = (language: 'en' | 'hi', name: string, code: string) =>
  TEXTS[language](name, code);
