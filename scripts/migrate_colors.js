const fs = require('fs');
const path = require('path');

const replacements = [
  { regex: /#0f0f10/gi, replacement: 'var(--color-bg-base)' },
  { regex: /#141416/gi, replacement: 'var(--color-surface)' },
  { regex: /#1b1b1d/gi, replacement: 'var(--color-surface)' },
  { regex: /#18181b/gi, replacement: 'var(--color-bg-base)' },
  { regex: /#212124/gi, replacement: 'var(--color-surface-hover)' },
  { regex: /#232326/gi, replacement: 'var(--color-border)' },
  { regex: /#2b2b2f/gi, replacement: 'var(--color-border)' },
  { regex: /#1c1c1f/gi, replacement: 'var(--color-border)' },
  { regex: /#323236/gi, replacement: 'var(--color-border)' },
  { regex: /#0a0a0a/gi, replacement: 'var(--color-bg-base)' },
  { regex: /#131315/gi, replacement: 'var(--color-surface)' },
  { regex: /#0c0c0e/gi, replacement: 'var(--color-bg-base)' },
  { regex: /#141414/gi, replacement: 'var(--color-surface)' },
  { regex: /#1e1e1e/gi, replacement: 'var(--color-surface)' },
  { regex: /#1b1b1b/gi, replacement: 'var(--color-surface)' },
  { regex: /#252525/gi, replacement: 'var(--color-surface-hover)' },
  { regex: /#242427/gi, replacement: 'var(--color-border)' },
  { regex: /#3b3b40/gi, replacement: 'var(--color-border)' },
  { regex: /#222222/gi, replacement: 'var(--color-border)' },
  { regex: /#333333/gi, replacement: 'var(--color-border)' },
  { regex: /#2d2d2d/gi, replacement: 'var(--color-border)' },
  { regex: /#3d3d3d/gi, replacement: 'var(--color-border)' },
  { regex: /#444444/gi, replacement: 'var(--color-text-muted)' },
  { regex: /#444/gi, replacement: 'var(--color-text-muted)' },
  { regex: /#333/gi, replacement: 'var(--color-border)' },
  { regex: /color:\s*['"]#fff['"]/gi, replacement: "color: 'var(--color-text-main)'" },
  { regex: /color:\s*['"]#ffffff['"]/gi, replacement: "color: 'var(--color-text-main)'" },
  { regex: /color:\s*['"]#f5f5f7['"]/gi, replacement: "color: 'var(--color-text-main)'" },
  { regex: /color:\s*['"]#eee['"]/gi, replacement: "color: 'var(--color-text-main)'" },
  { regex: /color:\s*['"]#888['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#aaa['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#aaaaaa['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#bbb['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#ccc['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#666['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]#555555['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /color:\s*['"]var\(--color-text-muted,\s*#888\)['"]/gi, replacement: "color: 'var(--color-text-muted)'" },
  { regex: /borderTop:\s*['"]1px solid var\(--color-border,\s*#232326\)['"]/gi, replacement: "borderTop: '1px solid var(--color-border)'" }
];

function processDirectory(directory) {
  fs.readdirSync(directory).forEach(file => {
    const fullPath = path.join(directory, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let modified = false;
      
      replacements.forEach(({ regex, replacement }) => {
        if (regex.test(content)) {
          content = content.replace(regex, replacement);
          modified = true;
        }
      });
      
      if (modified) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated: ${fullPath}`);
      }
    }
  });
}

processDirectory('c:/Dev/proyecto_devoluciones/web/gestor/src');
processDirectory('c:/Dev/proyecto_devoluciones/web/compartido/componentes');
processDirectory('c:/Dev/proyecto_devoluciones/web/cliente/src');

console.log('Migración de colores completada.');
