export default function CheckoutLoading() {
  return (
    <main className="bg-paper min-h-screen" aria-busy="true">
      <div className="page-container py-6 md:py-8">
        <div className="border-ash border-b pb-4">
          <div className="bg-concrete h-7 w-72 animate-pulse" />
          <div className="bg-concrete mt-2 h-4 w-56 animate-pulse" />
        </div>
        <div className="bg-concrete mt-4 h-12 w-full animate-pulse" />
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="bg-concrete h-8 w-80 animate-pulse" />
            <div className="bg-concrete h-4 w-56 animate-pulse" />
            <div className="bg-concrete h-24 w-full animate-pulse" />
          </div>
          <div className="lg:col-span-5">
            <div className="bg-concrete h-72 w-full animate-pulse" />
          </div>
        </div>
      </div>
    </main>
  );
}
