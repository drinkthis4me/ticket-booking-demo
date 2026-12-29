export default function BookingDetailLoading() {
  return (
    <main className="bg-paper min-h-screen">
      <div className="page-container py-8 md:py-12">
        <div className="bg-concrete h-4 w-28" />
        <div className="bg-concrete mt-6 h-10 w-2/3" />
        <div className="bg-concrete mt-3 h-5 w-1/2" />
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="border-ash bg-concrete h-80 border" />
            <div className="border-ash bg-concrete h-80 border" />
          </div>
          <div className="lg:col-span-5">
            <div className="bg-concrete h-64" />
          </div>
        </div>
      </div>
    </main>
  );
}
