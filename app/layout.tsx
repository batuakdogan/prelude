import "./style.css";
export const metadata = {
  title: "Prelude · Local workspace",
  description: "A simulated desktop with contextual actions.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
