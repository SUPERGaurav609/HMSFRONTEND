import config from '../config/appConfig';

/**
 * Resolve backend-served upload paths (e.g. /uploads/avatars/...) to the active API origin
 * so uploaded images load reliably across both localhost (port 5001) and production deployments.
 */
export const resolveAssetUrl = (pathOrUrl) => {
  if (!pathOrUrl || typeof pathOrUrl !== 'string') return '';
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;

  const base = (config.apiBaseUrl || '/api').replace(/\/+$/, '');
  const origin = base.endsWith('/api') ? base.slice(0, -4) : base;

  if (!origin || origin.startsWith('/')) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }

  return trimmed.startsWith('/') ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
};

export default resolveAssetUrl;
