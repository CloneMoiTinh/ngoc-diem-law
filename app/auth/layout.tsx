export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-gradient-to-b from-slate-50 to-slate-100 min-h-svh">
      {children}
    </div>
  );
}
