/**
 * Sertifikat QR-ı `https://mimedu.az/sertifikat-yoxla/{code}` ünvanını saxlayır.
 * Başqa domen/format gəlsə də kodu çıxarmağa çalışırıq; tanınmasa `null`.
 */
export function extractCertificateCode(payload: string | undefined | null): string | null {
  if (!payload) return null;
  const value = payload.trim();

  const fromUrl = /sertifikat-yoxla\/([^/?#\s]+)/i.exec(value);
  if (fromUrl) return decodeURIComponent(fromUrl[1]);

  // QR-da yalnız kodun özü ola bilər (məs. MIM-2026-4417).
  if (/^[A-Za-z0-9][A-Za-z0-9-]{3,40}$/.test(value)) return value;

  return null;
}
