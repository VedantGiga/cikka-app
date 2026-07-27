const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'All V.1.0.0.html');
const outputPath = path.join(__dirname, '..', 'src', 'components', 'CikkaWebApp.web.tsx');

let html = fs.readFileSync(htmlPath, 'utf8');

// Fix logo path reference
html = html.replace('./Cikka Logo (Non-png).png', 'Cikka Logo (Non-png).png');

// Hide and remove background circles and glowing blobs
const customCssFix = `
    .blob, .blob-purple, .blob-indigo, .blob-pink { display: none !important; }
    div[style*="radial-gradient"] { background-image: none !important; }
    div[style*="border-radius:50%"]:not([class*="avatar"]):not(#splash-logo) { opacity: 0 !important; display: none !important; }
`;

html = html.replace('</style>', `${customCssFix}\n</style>`);

const content = `import React from 'react';

const HTML_CONTENT = ${JSON.stringify(html)};

export default function CikkaWebApp() {
  return (
    <iframe
      srcDoc={HTML_CONTENT}
      style={{
        width: '100vw',
        height: '100vh',
        border: 'none',
        outline: 'none',
        backgroundColor: '#050507',
        display: 'block',
      }}
      title="Cikka App Prototype"
    />
  );
}
`;

fs.writeFileSync(outputPath, content, 'utf8');
console.log('Successfully updated CikkaWebApp.web.tsx without background circles');
