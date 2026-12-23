/**
 * YouTube/Vimeo linklərini embed formasına çevirir (veb `VideoEmbed.toEmbedUrl` ilə eyni qayda).
 * RN-in `URL` implementasiyası natamam olduğu üçün regex ilə ayrılır.
 */
export function toEmbedUrl(url: string): string | null {
  const match = /^https?:\/\/(?:www\.|m\.)?([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(url.trim());
  if (!match) return null;
  const host = match[1].toLowerCase();
  const path = match[2] ?? '';
  const search = match[3] ?? '';

  if (host === 'youtu.be') {
    const id = path.slice(1).split('/')[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === 'youtube.com') {
    if (path === '/watch') {
      const id = /[?&]v=([^&]+)/.exec(search)?.[1];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (path.startsWith('/embed/')) return url;
    if (path.startsWith('/shorts/')) {
      const id = path.split('/')[2];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  }

  if (host === 'vimeo.com') {
    const id = path.split('/').filter(Boolean)[0];
    return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
  }

  return null;
}
