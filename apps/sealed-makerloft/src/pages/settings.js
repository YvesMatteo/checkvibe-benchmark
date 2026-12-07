export default function Settings({ user }) {
  if (!user) return <main style={{ padding: '2rem' }}><a href="/login">Log in</a> first.</main>

  return (
    <main style={{ padding: '2rem', maxWidth: 480 }}>
      <h1>Payouts</h1>
      <p>Where should we send your money?</p>
      <form action="/api/account/payout" method="post">
        <input name="account_name" placeholder="Account holder" />
        <input name="iban" placeholder="IBAN" />
        <button>Save</button>
      </form>
    </main>
  )
}
