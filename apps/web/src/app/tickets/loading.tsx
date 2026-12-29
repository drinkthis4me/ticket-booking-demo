export default function TicketsLoading() {
  return (
    <main className="bg-paper min-h-screen">
      <div className="page-container py-8 md:py-12">
        <div className="bg-concrete h-10 w-48" />
        <div className="border-ash mt-6 flex gap-6 border-b pb-3">
          <div className="bg-concrete h-5 w-24" />
          <div className="bg-concrete h-5 w-16" />
        </div>
        <div className="mt-0">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="border-ash border-t py-4">
              <div className="flex gap-4">
                <div className="bg-concrete h-14 w-14 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="bg-concrete h-5 w-2/3" />
                  <div className="bg-concrete h-4 w-1/2" />
                  <div className="bg-concrete h-4 w-1/3" />
                </div>
              </div>
            </div>
          ))}
          <div className="border-ash border-t" />
        </div>
      </div>
    </main>
  );
}
