// Colours come only from the tokens in packages/ui/src/tokens.css (SPEC 12.8).
const NAMES =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';

const VALUE =
  /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NAMED = new RegExp(`(?<![\\w-])(?:${NAMES.split(' ').join('|')})(?![\\w-])`, 'i');
const TAILWIND =
  /(?<![\w-])(?:bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|shadow|accent|caret|decoration|divide|placeholder|from|via|to)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/;
const COLOR_PROPERTY = /color|background|border|outline|fill|stroke|shadow/i;

const meta = {
  type: 'problem',
  schema: [],
  messages: { color: "Use a colour token instead of '{{value}}'." },
};

export const scriptRule = {
  meta,
  create(context) {
    const check = (node, text, pattern) => {
      const value = pattern.exec(text)?.[0];
      if (value) context.report({ node, messageId: 'color', data: { value } });
    };
    const checkNamed = (name, value) => {
      const literal = value?.type === 'JSXExpressionContainer' ? value.expression : value;
      if (literal?.type !== 'Literal' || typeof literal.value !== 'string') return;
      if (COLOR_PROPERTY.test(name)) check(literal, literal.value, NAMED);
    };
    const checkText = (node, text) => {
      check(node, text, VALUE);
      check(node, text, TAILWIND);
    };
    return {
      Literal(node) {
        if (typeof node.value === 'string') checkText(node, node.value);
      },
      TemplateElement: (node) => checkText(node, node.value.raw),
      Property: (node) => checkNamed(String(node.key.name ?? node.key.value), node.value),
      JSXAttribute: (node) => checkNamed(String(node.name.name), node.value),
    };
  },
};

export const styleRule = {
  meta,
  create(context) {
    return {
      Declaration(node) {
        const text = context.sourceCode.getText(node);
        const property = text.slice(0, text.indexOf(':'));
        const body = text.slice(text.indexOf(':') + 1);
        const named = /^\s*--/.test(property) || COLOR_PROPERTY.test(property);
        const value = VALUE.exec(body)?.[0] ?? (named ? NAMED.exec(body)?.[0] : undefined);
        if (value) context.report({ loc: node.loc, messageId: 'color', data: { value } });
      },
      Atrule(node) {
        if (node.name !== 'apply') return;
        const value = TAILWIND.exec(context.sourceCode.getText(node))?.[0];
        if (value) context.report({ loc: node.loc, messageId: 'color', data: { value } });
      },
    };
  },
};
