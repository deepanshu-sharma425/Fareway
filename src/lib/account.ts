/** Rules for the sign-in and sign-up forms. The app and the server both use them. */

export interface User {
  id: string;
  name: string;
  email: string;
}

/** One letter that stands for a person. */
export const initialOf = (name: string) => Array.from(name.trim())[0]?.toUpperCase() ?? '';

export interface AccountForm {
  name: string;
  email: string;
  password: string;
}

/** Why signing in with Google did not work. */
export type GoogleProblem = 'cancelled' | 'password' | 'failed';

export type FormErrors = Partial<Record<keyof AccountForm, string>>;

export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 200;

export const cleanEmail = (email: string) => email.trim().toLowerCase();

export function checkSignIn({ email, password }: Omit<AccountForm, 'name'>): FormErrors {
  const errors: FormErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail(email)) || email.length > 254) {
    errors.email = 'Enter an email address, like asha@example.com';
  }
  if (password.length === 0) errors.password = 'Enter your password';
  else if (password.length > PASSWORD_MAX) errors.password = 'This password is too long';
  return errors;
}

export const CODE_LENGTH = 6;
/** People copy the code with a space in the middle. */
export const cleanCode = (code: string) => code.replace(/\D/g, '');

export function checkNewPassword(password: string): string | undefined {
  if (password.length < PASSWORD_MIN) return `Use ${PASSWORD_MIN} characters or more`;
  return password.length > PASSWORD_MAX ? 'This password is too long' : undefined;
}

export function checkSignUp(form: AccountForm): FormErrors {
  const errors = checkSignIn(form);
  if (form.name.trim().length === 0) errors.name = 'Enter your name';
  else if (form.name.trim().length > 60) errors.name = 'Use 60 letters or fewer';
  if (!errors.password && form.password.length < PASSWORD_MIN) {
    errors.password = `Use ${PASSWORD_MIN} characters or more`;
  }
  return errors;
}
