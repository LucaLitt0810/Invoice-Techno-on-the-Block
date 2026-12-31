export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden bg-background">
      <div className="grid-bg absolute inset-0 opacity-60" />
      <div className="auth-glow absolute -right-[20rem] -top-[20rem] h-[52rem] w-[52rem] rounded-full" />
      <div className="absolute inset-y-0 left-[8vw] hidden w-px bg-border/10 lg:block" />
      <div className="absolute inset-x-0 bottom-24 hidden h-px bg-border/10 md:block" />
    </div>
  );
}
