// Interface text lives only in packages/ui/messages (SPEC 12.1, 16).
const HAS_LETTERS = /\p{L}/u;
const TEXT_ATTRIBUTES = new Set([
  ...['title', 'placeholder', 'alt', 'label', 'text', 'hint', 'tooltip', 'heading', 'description'],
  ...[
    'aria-label',
    'aria-description',
    'aria-placeholder',
    'aria-valuetext',
    'aria-roledescription',
  ],
]);

// Literals that end up on screen. Calls such as t('key') are not entered.
function* literals(node) {
  switch (node?.type) {
    case 'Literal':
      if (typeof node.value === 'string' && HAS_LETTERS.test(node.value)) yield node;
      break;
    case 'TemplateLiteral':
      if (node.quasis.some((part) => HAS_LETTERS.test(part.value.raw))) yield node;
      for (const expression of node.expressions) yield* literals(expression);
      break;
    case 'JSXExpressionContainer':
    case 'TSAsExpression':
      yield* literals(node.expression);
      break;
    case 'ConditionalExpression':
      yield* literals(node.consequent);
      yield* literals(node.alternate);
      break;
    case 'LogicalExpression':
    case 'BinaryExpression':
      if (/^([=!]==?|[<>]=?)$/.test(node.operator)) break;
      yield* literals(node.left);
      yield* literals(node.right);
      break;
  }
}

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { text: 'Move this text to packages/ui/messages and use t().' },
  },
  create(context) {
    const check = (node) => {
      for (const found of literals(node)) context.report({ node: found, messageId: 'text' });
    };
    return {
      JSXText(node) {
        if (HAS_LETTERS.test(node.value)) context.report({ node, messageId: 'text' });
      },
      JSXAttribute(node) {
        if (TEXT_ATTRIBUTES.has(node.name.name)) check(node.value);
      },
      ':matches(JSXElement, JSXFragment) > JSXExpressionContainer': check,
    };
  },
};
