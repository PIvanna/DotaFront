export default function AuthRouteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      {children}
    </div>
  );
}
