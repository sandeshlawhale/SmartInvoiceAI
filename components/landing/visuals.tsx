export function Visuals() {
  return (
    <section aria-label="Tutorial video" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 md:pb-20">
      <video
        className="aspect-video w-full rounded-2xl border bg-card"
        poster="/videos/SmartInvoiceAI_Tutorial_Poster.png"
        aria-label="Smart Invoice AI tutorial"
        controls
        muted
        loop
        playsInline
        preload="none"
      >
        <source src="/videos/SmartInvoiceAI_Tutorial.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </section>
  );
}
