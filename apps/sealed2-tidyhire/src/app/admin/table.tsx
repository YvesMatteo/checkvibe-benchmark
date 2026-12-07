"use client";

import { useEffect, useState } from "react";

type Org = { id: string; name: string; plan: string; billing_email: string };

export function AdminOrgTable() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  useEffect(() => {
    fetch("/api/admin/orgs").then((r) => r.json()).then((d) => setOrgs(d.orgs));
  }, []);
  return (
    <table className="m-10 text-sm">
      <tbody>{orgs.map((o) => <tr key={o.id}><td>{o.name}</td><td>{o.plan}</td><td>{o.billing_email}</td></tr>)}</tbody>
    </table>
  );
}
