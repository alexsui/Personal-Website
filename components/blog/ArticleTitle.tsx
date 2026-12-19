// Keep a question together when it follows a Chinese comma or a quoted request.
// Allow either phrase to wrap on narrow screens without changing the stored title.
export default function ArticleTitle({ title }: { title: string }) {
  const parts = title.match(/^(.+?，|“.+?”)( *)(.+[？?])$/u);
  if (!parts) return title;
  const [, first, space, question] = parts;
  return (
    <>
      <span className="inline-block max-w-full text-balance">{first}</span>
      {space}
      <span className="inline-block max-w-full text-balance">{question}</span>
    </>
  );
}
