/** Shop route-transition skeleton. */
export default function Loading() {
  return (
    <section aria-busy="true" className="pb-24 pt-[124px] md:pt-[148px]">
      <div className="wrap">
        <div className="skeleton h-3 w-28 rounded-full" />
        <div className="skeleton mt-6 h-14 w-2/3 max-w-lg rounded-[3px]" />
        <div className="mt-10 flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="mt-10 grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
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
