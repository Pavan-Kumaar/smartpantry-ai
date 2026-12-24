const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;

interface YoutubeSearchResponse {
  items?: { id?: { videoId?: string } }[];
}

export async function searchRecipeVideoId(title: string): Promise<string | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || !title.trim()) return null;

  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "1",
    videoEmbeddable: "true",
    safeSearch: "strict",
    q: `${title.trim()} recipe`,
    key: apiKey,
  });

  try {
    const response = await fetch(`${YOUTUBE_SEARCH_URL}?${params}`, {
      next: { revalidate: ONE_WEEK_SECONDS },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as YoutubeSearchResponse;
    const videoId = data.items?.[0]?.id?.videoId;
    return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}
