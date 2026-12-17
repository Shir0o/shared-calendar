import { describe, expect, it } from 'vitest';
import { ToolInputError, toolErrorText } from '../src/types';

describe('toolErrorText', () => {
  it('surfaces input validation messages to MCP clients', () => {
    expect(toolErrorText(new ToolInputError('timed events need duration_minutes or end'))).toBe(
      'Error: timed events need duration_minutes or end',
    );
  });

  it('returns a generic message for internal store errors', () => {
    const text = toolErrorText(new Error('Firestore list failed: upstream body with user@example.com secret'));
    expect(text).toBe('Error: The calendar service is temporarily unavailable. Please try again.');
    expect(text).not.toContain('upstream body');
    expect(text).not.toContain('user@example.com');
  });
});
