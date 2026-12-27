/** Without the punctuation after an address, as in "see https://a.com." */
const URL_PATTERN = /(https?:\/\/[^\s<>"]*[^\s<>"'.,;:!?)\]])/gi;

/** Plain text in which web addresses can be clicked. */
export function LinkedText({ children }: { children: string }) {
  // Splitting by a group keeps the matches, at every other place.
  return children.split(URL_PATTERN).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="rounded-sm text-primary underline underline-offset-2 hover:text-primary-hover"
      >
        {part}
      </a>
    )
  );
}
