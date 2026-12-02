function paragraphsOf(description: string) {
  return description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** About copy from the API, capped at the 68ch measure. */
export function EventDetailAbout({ description }: { description: string }) {
  const paragraphs = paragraphsOf(description);

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <section data-slot="event-detail-about" aria-labelledby="event-detail-about-heading">
      <h2 id="event-detail-about-heading" className="type-title-1">
        About this show
      </h2>
      <div className="mt-4 max-w-[68ch] space-y-4">
        {paragraphs.map((paragraph) => (
          <p key={paragraph} className="type-body">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
