import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { MemoryStore } from '../src/memory';
import { createCalendarServer } from '../src/server';
import type { CalendarStore } from '../src/types';

async function connected(store: CalendarStore) {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createCalendarServer(store, 'test');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

function textOf(result: Awaited<ReturnType<Client['callTool']>>): string {
  const content = result.content as { type: string; text?: string }[];
  return content.map((item) => item.text ?? '').join('\n');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createCalendarServer error handling', () => {
  it('does not expose internal store errors to MCP clients', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = {
      listEvents: async () => {
        throw new Error('Firestore list failed: upstream body with user@example.com secret');
      },
      getEvent: async () => null,
      createEvent: async () => 'id',
      updateEvent: async () => {
        throw new Error('unused');
      },
      deleteEvents: async () => 0,
      appendAudit: async () => {},
    } satisfies CalendarStore;
    const { client, close } = await connected(store);
    try {
      const result = await client.callTool({
        name: 'list_events',
        arguments: { from: '2026-01-01', to: '2026-01-02' },
      });
      expect(result.isError).toBe(true);
      expect(textOf(result)).not.toContain('upstream body');
      expect(textOf(result)).not.toContain('user@example.com');
    } finally {
      await close();
    }
    expect(log).toHaveBeenCalled();
  });

  it('keeps input validation messages visible to MCP clients', async () => {
    const { client, close } = await connected(new MemoryStore());
    try {
      const result = await client.callTool({
        name: 'create_event',
        arguments: { title: 'No length', category: 'meeting', start: '2026-03-02T10:00:00Z' },
      });
      expect(result.isError).toBe(true);
      expect(textOf(result)).toMatch(/duration_minutes or end/);
    } finally {
      await close();
    }
  });
});
