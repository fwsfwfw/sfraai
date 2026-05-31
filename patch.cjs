const fs = require('fs');
let code = fs.readFileSync('test_parse4.ts', 'utf-8');
code = code.replace(
  '// Fix stray markdown sefaria links that might have spaces or invalid encoding',
  'console.log("AFTER LOOP:", result);\n  // Fix stray markdown'
);
code = code.replace(
  '// Hide raw sefaria links that are not part of a markdown link',
  'console.log("AFTER ENCODE:", result);\n  // Hide raw sefaria links'
);
fs.writeFileSync('test_parse5.ts', code);
