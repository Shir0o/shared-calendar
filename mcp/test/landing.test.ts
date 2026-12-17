import { describe, expect, it } from 'vitest';
import { landingHtml } from '../worker/landing';

describe('MCP landing page', () => {
  it('describes the actual read/change/delete permissions and 30-day access', () => {
    const html = landingHtml();
    expect(html).toMatch(/read every event/i);
    expect(html).toMatch(/create, edit, or delete any event/i);
    expect(html).toMatch(/audit log/i);
    expect(html).toMatch(/30 days/i);
  });

  it('does not claim the MCP has the same access as the app', () => {
    expect(landingHtml()).not.toMatch(/same access rules apply as in the app/i);
  });
});
