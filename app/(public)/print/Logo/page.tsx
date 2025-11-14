// app/(public)/print/Logo/page.tsx
import React from 'react';
import { fetchAndRenderLogo } from './Logo';

const LogoPage = async () => {
  const LogoComponent = await fetchAndRenderLogo();

  return (
    <div>
      <h1>Logo Preview</h1>
      <p>This is how the logo will appear on your print pages.</p>
      <div style={{ border: '1px solid #eee', padding: '20px', marginTop: '20px' }}>
        {LogoComponent}
      </div>
    </div>
  );
};

export default LogoPage;
