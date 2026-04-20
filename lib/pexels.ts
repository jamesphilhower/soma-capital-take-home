type PexelsResponse = {
  photos: { src: { medium: string } }[];
};

export async function searchPexelsImage(query: string): Promise<string> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn('PEXELS_API_KEY not set; skipping image lookup');
    return '';
  }
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1`;
    const res = await fetch(url, { headers: { Authorization: apiKey } });
    if (!res.ok) throw new Error(`Pexels ${res.status}`);
    const data: PexelsResponse = await res.json();
    return data.photos[0]?.src.medium ?? '';
  } catch (error) {
    console.error('Pexels lookup failed:', error);
    return '';
  }
}
