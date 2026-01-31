
/**
 * Service to interact with Reddit via RSS (through rss2json)
 * This enables true keyword search (including Chinese) which the API was limiting.
 */

export const searchMemes = async (query, count = 25) => {
  try {
    const safeQuery = query.trim() || 'memes';
    
    // Use rss2json to convert Reddit's RSS search feed to JSON
    // We encode the *internal* query twice? No, just once for the RSS URL, then that entire URL is encoded for rss2json
    const redditRssUrl = `https://www.reddit.com/search.rss?q=${encodeURIComponent(safeQuery)}&sort=relevance&t=all`;
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(redditRssUrl)}`;
    
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error('Network response was not ok');
    
    const data = await response.json();
    
    if (data.status !== 'ok') {
        throw new Error('Failed to fetch RSS feed');
    }

    const memes = (data.items || []).map(item => {
      // RSS content contains HTML. We need to extract the image.
      // Reddit RSS descriptions usually have a table. 
      // We look for the "link" to the image or the thumbnail.
      
      // Strategy 1: regex for standard reddit image hosting
      // Look for href inside the content that points to i.redd.it or external image
      const content = item.content || item.description || "";
      
      // Try to find the high-res image link representing the post
      // Usually in the format: <span><a href="[URL]">[link]</a></span>
      const linkMatch = content.match(/<span><a href="([^"]+)">\[link\]<\/a><\/span>/);
      let imageUrl = linkMatch ? linkMatch[1] : null;

      // Fallback: Try to find any img src if [link] not found
      if (!imageUrl) {
          const imgMatch = content.match(/src="([^"]+)"/);
          if (imgMatch) imageUrl = imgMatch[1];
      }

      // If still no image, or it's a verify text post, verify extension
      if (!imageUrl || !imageUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          // If the link itself is an image, use it
          if (item.link && item.link.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
             imageUrl = item.link;
          } else {
             // Skip text only posts by returning null, filter later
             return null;
          }
      }

      // Fix encoded ampersands in URLs
      imageUrl = imageUrl.replace(/&amp;/g, '&');

      return {
        id: item.guid,
        title: item.title,
        url: imageUrl,
        permalink: item.link,
        author: item.author,
        subreddit: "reddit", // RSS doesn't verify subreddit cleanly in item, usually part of category
        ups: 0, // RSS doesn't provide upvote count
        nsfw: false
      };
    }).filter(Boolean); // Remove nulls

    if (memes.length === 0) {
        throw new Error(`No memes found for '${safeQuery}'.`);
    }

    return {
      memes,
      after: null 
    };
  } catch (error) {
    console.error('Error fetching memes:', error);
    throw error;
  }
};
