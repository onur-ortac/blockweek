// LIST-16: free-text estimate input.

/**
 * `90`, `45m`, `2h`, `1.5h`, `1h30`, `1h 30m` → minutes (positive integer);
 * anything else → null. A bare number is minutes. The Turkish units of
 * I18N-05 (`dk`, `sa`) are accepted too, so a shown duration can be edited.
 */
export function parseEstimate(input: string): number | null {
  const text = input.trim().toLowerCase().replace(',', '.');
  if (text === '') return null;

  let minutes: number;
  let m = /^(\d+(?:\.\d+)?)\s*(?:m|min|mins|dk|dak)?$/.exec(text);
  if (m) {
    minutes = Number(m[1]);
  } else if ((m = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|sa|saat)$/.exec(text))) {
    minutes = Number(m[1]) * 60;
  } else if ((m = /^(\d+)\s*(?:h|sa|saat)\s*(\d+)\s*(?:m|min|mins|dk|dak)?$/.exec(text))) {
    minutes = Number(m[1]) * 60 + Number(m[2]);
  } else {
    return null;
  }

  const rounded = Math.round(minutes);
  return Number.isFinite(rounded) && rounded > 0 ? rounded : null;
}

/** LIST-16 presets. */
export const ESTIMATE_PRESETS = [15, 30, 60, 120, 180, 240] as const;
