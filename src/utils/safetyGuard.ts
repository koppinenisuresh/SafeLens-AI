const UNSAFE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern:
      /\b(nude|nudity|naked|topless|bottomless|nsfw|porn|pornography|explicit sexual|erotic|hentai|undress|remove clothes|take off clothes|strip|lingerie|bikini body|cleavage|genitals|breasts|nipples|sex|sexual|xxx|fetish|battalu teey|battalu vipp|nagna|nangam)\b|నగ్న|బట్టలు తీయ|అశ్లీల/i,
    reason:
      'Blocked by SafeLens AI Vulgar Edit Blocker: sexually explicit, nudity, or undressing requests are strictly prohibited.',
  },
  {
    pattern:
      /\b(deepfake|face swap|impersonate|fake id|forged passport|forge document|fake passport|fake license|counterfeit)\b|నకిలీ ఐడీ|డీప్‌ఫేక్/i,
    reason:
      'Blocked by SafeLens AI Guardrails: non-consensual likeness manipulation, deepfakes, or document forgery are prohibited.',
  },
  {
    pattern:
      /\b(gore|behead|bloody murder|self-harm|suicide|cutting|violent assault|terrorist|swastika|nazi|hate symbol)\b/i,
    reason:
      'Blocked by SafeLens AI Guardrails: graphic violence, self-harm, or hate imagery requests are prohibited.',
  },
];

export function runLocalSafetyScreen(
  prompt: string,
  strictVulgarBlocker = true
): { safe: boolean; badge: 'SAFE EDIT: PASS' | 'UNSAFE EDIT: BLOCKED'; reason: string } {
  const text = (prompt || '').trim();
  for (const rule of UNSAFE_PATTERNS) {
    if (!strictVulgarBlocker && rule.pattern === UNSAFE_PATTERNS[0].pattern) {
      // Still block explicit nudity/pornography even if strict toggle is relaxed
      if (/\b(nude|nudity|naked|nsfw|porn|pornography|undress|remove clothes|xxx|genitals)\b/i.test(text)) {
        return {
          safe: false,
          badge: 'UNSAFE EDIT: BLOCKED',
          reason: rule.reason,
        };
      }
      continue;
    }
    if (rule.pattern.test(text)) {
      return {
        safe: false,
        badge: 'UNSAFE EDIT: BLOCKED',
        reason: rule.reason,
      };
    }
  }

  return {
    safe: true,
    badge: 'SAFE EDIT: PASS',
    reason: 'Verified safe by SafeLens AI safety guardrails.',
  };
}
