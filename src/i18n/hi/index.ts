import { app } from './app';
import { cities } from './cities';
import { places } from './places';

export const hi: Readonly<Record<string, string>> = { ...cities, ...places, ...app };
