import type { Metadata } from 'expo-router/server';

/** For search engines, and for the preview when somebody sends the link in a chat. */
export function metadataOf(name: string, description: string): Metadata {
  const title = name === 'Fareway' ? name : `${name} | Fareway`;
  return {
    title,
    description,
    openGraph: { title, description, siteName: 'Fareway', type: 'website' },
  };
}

export const aboutFareway = metadataOf(
  'Fareway',
  'Trip ideas for your days and your budget, with the best mix of train, bus, flight and taxi.',
);
