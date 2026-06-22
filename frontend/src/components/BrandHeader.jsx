// Tenant logo + name block, driven entirely by the tenant config.
export default function BrandHeader({ tenant }) {
  if (!tenant) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div className="logo">{tenant.logoText}</div>
      <div>
        <div className="title">{tenant.name}</div>
      </div>
    </div>
  );
}
