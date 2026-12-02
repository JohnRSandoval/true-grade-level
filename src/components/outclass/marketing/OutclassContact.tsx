import "server-only";

export function OutclassContact() {
  const address = process.env.OUTCLASS_CONTACT_EMAIL?.trim();
  if (!address || !/^[a-z0-9.!+_-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address)) {
    return <>Outclass has not published a contact email for early access.</>;
  }
  return <a href={"mailto:" + address}>{address}</a>;
}
