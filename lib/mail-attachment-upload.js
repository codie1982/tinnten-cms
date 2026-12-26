import { API_BASE_URL, ENDPOINTS } from '@/config/api';
import { getAuthToken } from '@/lib/authToken';

// The browser submits the file to Tinnten Server. Only a GRNT-owned key
// can be attached to the eventual send. External URLs are not accepted.
export async function uploadMailAttachment(file, replyToId) {
  if (!file) throw new Error('Dosya bulunamadı.');

  const formData = new FormData();
  formData.append('file', file);
  if (replyToId) formData.append('replyToId', replyToId);

  const token = getAuthToken();
  if (!token) throw new Error('Dosya yüklemek için oturum açın.');
  const headers = { Authorization: `Bearer ${token}` };

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${ENDPOINTS.email.attachmentUpload}`, {
      method: 'POST',
      credentials: 'include',
      redirect: 'error',
      headers, // Content-Type YOK → tarayıcı multipart/form-data + boundary üretir
      body: formData,
    });
  } catch {
    throw new Error('Sunucuya ulaşılamadı.');
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // gövde JSON değilse (ör. backend güncel değil → HTML 404) aşağıda ele alınır
  }

  if (!res.ok) {
    const message =
      json?.message ||
      json?.status?.description ||
      (json === null
        ? 'Yükleme ucu bulunamadı — backend güncel değil, servisi yeniden başlatın.'
        : `Yükleme başarısız (${res.status}).`);
    throw new Error(message);
  }

  const data = json?.data ?? json;
  if (typeof data?.key !== 'string' || !data.key) throw new Error('Yükleme yanıtı geçersiz.');

  return {
    filename: data.filename || file.name,
    key: data.key,
    size: data.size ?? file.size,
    mimeType: data.mimeType || file.type,
  };
}
