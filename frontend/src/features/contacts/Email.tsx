/** An email address. In a narrow column it breaks before the @, not in the middle of a word. */
export function Email({ address }: { address: string }) {
  const at = address.indexOf('@')
  return (
    <>
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </>
  )
}
