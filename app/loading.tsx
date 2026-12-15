/** Route-transition skeleton (home + shared fallback). */
export default function Loading() {
  return (
    <section aria-busy="true" className="pb-24 pt-[124px] md:pt-[148px]">
      <div className="wrap">
        <div className="skeleton h-3 w-32 rounded-full" />
        <div className="skeleton mt-6 h-16 w-3/4 max-w-xl rounded-[3px]" />
        <div className="skeleton mt-4 h-16 w-1/2 max-w-md rounded-[3px]" />
        <div className="skeleton mt-8 h-4 w-64 rounded-full" />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/5] rounded-[3px]" />
              <div className="skeleton mt-3 h-3 w-2/3 rounded-full" />
              <div className="skeleton mt-2 h-3 w-1/3 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
