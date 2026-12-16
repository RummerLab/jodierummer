const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HAS_TIMEZONE = /(?:Z|[+-]\d{2}:\d{2})$/;

export const SCHEMA_FALLBACK_UPLOAD_DATE = '2014-10-03T00:00:00+10:00';

/** Google VideoObject uploadDate must be ISO 8601 with a time zone. */
export const toSchemaDateTime = (
  value: string | undefined,
  fallback = SCHEMA_FALLBACK_UPLOAD_DATE,
): string => {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) {
    return fallback;
  }

  if (DATE_ONLY.test(trimmed)) {
    return `${trimmed}T00:00:00+10:00`;
  }

  if (HAS_TIMEZONE.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return fallback;
  }

  return parsed.toISOString();
};
