// All network access goes through packages/core/net (SPEC 11.3).
const GLOBALS = new Set(['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport']);
const GLOBAL_OBJECTS = new Set(['window', 'globalThis', 'self', 'global']);
const MODULES = new Set([
  ...['http', 'https', 'http2', 'net', 'tls', 'dgram', 'dns', 'dns/promises'],
  ...['axios', 'undici', 'node-fetch', 'got', 'ky', 'superagent', 'ws'],
]);

const propertyName = (node) =>
  node.computed
    ? node.property.type === 'Literal' && String(node.property.value)
    : node.property.name;

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { network: "Network access ('{{name}}') is only allowed in packages/core/net." },
  },
  create(context) {
    const report = (node, name) => context.report({ node, messageId: 'network', data: { name } });
    const checkSource = (node, source) => {
      const name = typeof source?.value === 'string' && source.value.replace(/^node:/, '');
      if (name && MODULES.has(name)) report(node, source.value);
    };
    return {
      'Program:exit'(node) {
        const scope = context.sourceCode.getScope(node);
        const free = [
          ...scope.through,
          ...scope.variables.flatMap((v) => (v.defs.length ? [] : v.references)),
        ];
        for (const { identifier } of new Set(free)) {
          if (GLOBALS.has(identifier.name)) report(identifier, identifier.name);
        }
      },
      MemberExpression(node) {
        const name = propertyName(node);
        if (name === 'sendBeacon') report(node, name);
        if (node.object.type !== 'Identifier') return;
        if (GLOBAL_OBJECTS.has(node.object.name) && GLOBALS.has(name)) report(node, name);
        if (node.object.name === 'electron' && name === 'net') report(node, 'electron.net');
      },
      ImportDeclaration(node) {
        if (node.importKind === 'type') return;
        checkSource(node, node.source);
        if (node.source.value !== 'electron') return;
        for (const item of node.specifiers) {
          if (item.imported?.name === 'net') report(item, 'electron.net');
        }
      },
      ExportNamedDeclaration: (node) => checkSource(node, node.source),
      ExportAllDeclaration: (node) => checkSource(node, node.source),
      ImportExpression: (node) => checkSource(node, node.source),
      'CallExpression[callee.name="require"]': (node) => checkSource(node, node.arguments[0]),
    };
  },
};
