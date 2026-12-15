/** Product route-transition skeleton (gallery + buy box). */
export default function Loading() {
  return (
    <section aria-busy="true" className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <div className="skeleton h-3 w-44 rounded-full" />
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="skeleton aspect-[4/5] w-full rounded-[3px]" />
            <div className="mt-3 flex gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton aspect-[4/5] w-20 rounded-[2px]" />
              ))}
            </div>
          </div>
          <div>
            <div className="skeleton h-10 w-3/4 rounded-[3px]" />
            <div className="skeleton mt-4 h-4 w-1/3 rounded-full" />
            <div className="skeleton mt-8 h-3 w-24 rounded-full" />
            <div className="mt-3 flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-11 w-14 rounded-[2px]" />
              ))}
            </div>
            <div className="skeleton mt-8 h-12 w-full rounded-full" />
            <div className="skeleton mt-3 h-12 w-full rounded-full" />
            <div className="skeleton mt-8 h-3 w-full rounded-full" />
            <div className="skeleton mt-2 h-3 w-5/6 rounded-full" />
            <div className="skeleton mt-2 h-3 w-2/3 rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
