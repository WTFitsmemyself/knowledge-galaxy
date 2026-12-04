export const metadata = { title: 'Knowledge Galaxy' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#000', color: '#dfe6ff', font: '15px/1.5 system-ui' }}>{children}</body>
    </html>
  );
}
