export function cleanPhotoTopic(prompt: string): string {
  const stopWords = new Set([
    'generate',
    'create',
    'draw',
    'make',
    'show',
    'give',
    'find',
    'search',
    'get',
    'render',
    'paint',
    'me',
    'a',
    'an',
    'the',
    'of',
    'for',
    'with',
    'in',
    'on',
    'over',
    'picture',
    'pictures',
    'photo',
    'photos',
    'image',
    'images',
    'pic',
    'pics',
    'illustration',
    'drawing',
    'sketch',
    'wallpaper',
    'artwork',
    'realistic',
    'high',
    'quality',
    'detailed',
    'hd',
    '4k',
  ]);

  const words = (prompt || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stopWords.has(w));

  return words.join(' ').trim() || (prompt || 'nature').trim();
}

interface WikimediaPage {
  index?: number;
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
  }>;
}

export async function fetchWikimediaPhotoClient(prompt: string): Promise<string | null> {
  const cleanTopic = cleanPhotoTopic(prompt);
  const candidates = [cleanTopic];
  const words = cleanTopic.split(/\s+/).filter(Boolean);
  if (words.length > 2) {
    candidates.push(words.slice(0, 2).join(' '));
  }
  if (words.length > 1) {
    candidates.push(words[0]);
  }

  for (const topic of candidates) {
    try {
      const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap+${encodeURIComponent(
        topic
      )}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;
      const res = await fetch(apiUrl);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        query?: { pages?: Record<string, WikimediaPage> };
      };
      const pages = Object.values(data.query?.pages || {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const page of pages) {
        const info = page.imageinfo?.[0];
        const imgUrl = info?.thumburl || info?.url;
        if (imgUrl) {
          return imgUrl;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  return null;
}
