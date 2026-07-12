import assert from 'node:assert/strict';
import {
  createMcpServer,
  resolveApiKey,
  textResult,
  errorResult,
  DEFAULT_API_KEY_ENV_VAR,
} from '../dist/index.mjs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const pass = (label) => console.log(`PASS ${label}`);

const run = async () => {
  assert.equal(resolveApiKey(undefined), undefined);
  pass('resolveApiKey: no config returns undefined');

  assert.equal(resolveApiKey({ value: 'inline-key' }), 'inline-key');
  pass('resolveApiKey: reads config.value');

  process.env[DEFAULT_API_KEY_ENV_VAR] = 'env-key';
  assert.equal(resolveApiKey({}), 'env-key');
  delete process.env[DEFAULT_API_KEY_ENV_VAR];
  pass('resolveApiKey: reads default env var');

  process.env.CUSTOM_MCP_KEY = 'custom-env-key';
  assert.equal(resolveApiKey({ envVar: 'CUSTOM_MCP_KEY' }), 'custom-env-key');
  delete process.env.CUSTOM_MCP_KEY;
  pass('resolveApiKey: reads custom env var');

  assert.throws(
    () => resolveApiKey({ envVar: 'MISSING_KEY_VAR' }),
    (error) => error instanceof Error && error.message.includes('MISSING_KEY_VAR')
  );
  pass('resolveApiKey: throws when required and missing');

  assert.equal(resolveApiKey({ envVar: 'MISSING_KEY_VAR', required: false }), undefined);
  pass('resolveApiKey: optional missing key returns undefined');

  assert.deepEqual(textResult('hello'), {
    content: [{ type: 'text', text: 'hello' }],
  });
  pass('textResult: shape');

  assert.deepEqual(errorResult('boom'), {
    content: [{ type: 'text', text: 'boom' }],
    isError: true,
  });
  pass('errorResult: shape');

  const echoTool = {
    name: 'echo',
    description: 'Echo a message',
    inputSchema: {
      type: 'object',
      properties: { message: { type: 'string' } },
      required: ['message'],
    },
    handler: (args) => textResult(String(args.message)),
  };
  const throwingTool = {
    name: 'explode',
    description: 'Always throws',
    inputSchema: { type: 'object' },
    handler: () => {
      throw new Error('intentional failure');
    },
  };

  const forgeServer = createMcpServer({
    name: 'sanity-server',
    version: '0.0.1',
    apiKey: { value: 'sanity-key' },
    tools: [echoTool, throwingTool],
  });

  assert.equal(typeof forgeServer, 'object');
  assert.ok(forgeServer.server);
  assert.equal(typeof forgeServer.start, 'function');
  assert.equal(forgeServer.apiKey, 'sanity-key');
  pass('createMcpServer: returns server, apiKey, start');

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'sanity-client', version: '0.0.1' }, { capabilities: {} });
  await forgeServer.server.connect(serverTransport);
  await client.connect(clientTransport);

  const listed = await client.listTools();
  assert.equal(listed.tools.length, 2);
  assert.equal(listed.tools[0].name, 'echo');
  assert.deepEqual(listed.tools[0].inputSchema.required, ['message']);
  pass('pipeline: ListTools returns registered tools');

  const echoed = await client.callTool({ name: 'echo', arguments: { message: 'ping' } });
  assert.deepEqual(echoed.content, [{ type: 'text', text: 'ping' }]);
  assert.notEqual(echoed.isError, true);
  pass('pipeline: CallTool dispatches to handler');

  const unknown = await client.callTool({ name: 'nope', arguments: {} });
  assert.equal(unknown.isError, true);
  assert.ok(unknown.content[0].text.includes('nope'));
  pass('pipeline: unknown tool returns isError');

  const exploded = await client.callTool({ name: 'explode', arguments: {} });
  assert.equal(exploded.isError, true);
  assert.ok(exploded.content[0].text.includes('intentional failure'));
  pass('pipeline: handler exception wrapped as isError');

  await client.close();
  await forgeServer.server.close();
  pass('pipeline: clean shutdown');
};

run()
  .then(() => {
    console.log('All sanity checks passed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Sanity check failed:', error);
    process.exit(1);
  });
